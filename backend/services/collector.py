"""
Information Collector Service.
Gathers regional market news, hyper-local POI competitors (OpenStreetMap Nominatim + Overpass),
optional Serper/Tavily search results, and Wikipedia context asynchronously.
"""

import asyncio
import logging
import re
import xml.etree.ElementTree as ET
from typing import List, Dict, Any, Tuple
import aiohttp
from bs4 import BeautifulSoup
from config import get_settings

logger = logging.getLogger(__name__)


class InformationCollector:
    def __init__(self):
        self.headers = {
            "User-Agent": "LREngine/1.0 (https://github.com/lr-engine; feasibility-research)"
        }

    @staticmethod
    def _detect_region(text: str) -> Tuple[str, str, str]:
        lower = text.lower()
        if any(
            k in lower
            for k in (
                "india", "hyderabad", "bangalore", "bengaluru", "mumbai",
                "delhi", "chennai", "pune", "kolkata", "balanagar", "chintal",
                "telangana", "5000", "₹", "inr",
            )
        ):
            return ("en-IN", "IN", "IN:en")
        if any(k in lower for k in ("uk", "united kingdom", "london", "manchester")):
            return ("en-GB", "GB", "GB:en")
        if any(k in lower for k in ("canada", "toronto", "vancouver")):
            return ("en-CA", "CA", "CA:en")
        if any(k in lower for k in ("australia", "sydney", "melbourne")):
            return ("en-AU", "AU", "AU:en")
        return ("en-US", "US", "US:en")

    @staticmethod
    def _detect_poi_tags(text: str) -> Tuple[List[str], List[str]]:
        lower = text.lower()
        if any(k in lower for k in ("coffee", "cafe", "espresso", "americano", "tea", "bakery", "restaurant", "food")):
            return (
                ['["amenity"~"cafe|fast_food|restaurant|ice_cream"]', '["shop"~"coffee|bakery"]'],
                ['["amenity"~"college|university|school|hospital"]', '["office"]', '["landuse"="industrial"]'],
            )
        if any(k in lower for k in ("clinic", "health", "medical", "pharmacy", "dental")):
            return (
                ['["amenity"~"clinic|hospital|doctors|pharmacy|dentist"]'],
                ['["amenity"~"school|university|college"]', '["building"="residential"]'],
            )
        if any(k in lower for k in ("gym", "fitness", "yoga", "salon", "retail", "store")):
            return (
                ['["leisure"~"fitness_centre|sports_centre"]', '["shop"]'],
                ['["office"]', '["amenity"~"college|university"]'],
            )
        return ([], [])

    async def fetch_page_content(self, url: str) -> str:
        """Fetch raw HTML content from target web URL."""
        try:
            async with aiohttp.ClientSession(headers=self.headers) as session:
                async with session.get(url, timeout=aiohttp.ClientTimeout(total=10)) as response:
                    if response.status == 200:
                        html = await response.text()
                        soup = BeautifulSoup(html, "html.parser")
                        for element in soup(["script", "style", "nav", "footer", "header"]):
                            element.decompose()
                        text = soup.get_text(separator=" ", strip=True)
                        return text[:10000]
        except Exception as e:
            logger.warning("Failed to fetch %s: %s", url, e)
        return ""

    async def collect_market_intelligence(
        self,
        startup_idea: str,
        target_market: str = None,
        industry: str = None,
    ) -> List[Dict[str, Any]]:
        """
        Gathers live regional news, hyper-local POI competition/footfall anchors,
        optional Serper/Tavily web results, and Wikipedia context.
        """
        logger.info("Collecting market data for: %s", startup_idea[:60])
        settings = get_settings()
        knowledge_chunks: List[Dict[str, Any]] = []
        seen_urls = set()

        combined_text = f"{startup_idea} {target_market or ''} {industry or ''}"
        hl, gl, ceid = self._detect_region(combined_text)

        # Extract clean keywords (drop conversational filler and noisy punctuation)
        stop_words = {
            "i", "want", "wanna", "to", "start", "a", "an", "the", "of",
            "and", "all", "in", "area", "for", "with", "that", "is", "my",
        }
        words = [
            re.sub(r"[^a-zA-Z0-9]", "", w)
            for w in startup_idea.strip().split()
        ]
        words = [w for w in words if len(w) > 2 and w.lower() not in stop_words and not w.isdigit()]
        idea_keywords = " ".join(words[:5]) or startup_idea[:50]
        market_phrase = (target_market or "").strip()
        market_parts = [p.strip() for p in re.split(r"[,]+", market_phrase) if p.strip()]
        broad_region = market_parts[-1] if market_parts else ""
        broad_region = re.sub(r"\b\d{5,6}\b", "", broad_region).strip()
        industry_phrase = (industry or "").strip()

        news_queries = [
            f"{idea_keywords} {broad_region}".strip(),
            f"{industry_phrase.replace('/', ' ')} {broad_region or gl}".strip(),
        ]
        wiki_queries = [
            q for q in [
                " ".join(market_parts[-2:]) if market_parts else "",
                re.sub(r"[^a-zA-Z0-9 ]", " ", industry_phrase or idea_keywords).strip(),
            ] if q
        ]

        async def fetch_gnews(session: aiohttp.ClientSession, query: str) -> List[Dict[str, Any]]:
            found: List[Dict[str, Any]] = []
            try:
                async with session.get(
                    "https://news.google.com/rss/search",
                    params={"q": query, "hl": hl, "gl": gl, "ceid": ceid},
                    timeout=aiohttp.ClientTimeout(total=6),
                ) as response:
                    if response.status != 200:
                        return found
                    xml_text = await response.text()
                    root = ET.fromstring(xml_text)
                    for item in root.findall(".//item")[:4]:
                        title = (item.findtext("title") or "").strip()
                        link = (item.findtext("link") or "").strip()
                        desc_raw = (item.findtext("description") or "").strip()
                        desc = BeautifulSoup(desc_raw, "html.parser").get_text(" ", strip=True)
                        pub = (item.findtext("pubDate") or "").strip()
                        if title:
                            found.append({
                                "title": title,
                                "source_type": "live_news_research",
                                "content": f"{title}. {desc} ({pub})".strip(),
                                "url": link,
                            })
            except Exception as e:
                logger.warning("Google News RSS failed for %s: %s", query, e)
            return found

        async def fetch_wiki(session: aiohttp.ClientSession, query: str) -> List[Dict[str, Any]]:
            found: List[Dict[str, Any]] = []
            if not query:
                return found
            try:
                async with session.get(
                    "https://en.wikipedia.org/w/api.php",
                    params={
                        "action": "query",
                        "list": "search",
                        "srsearch": query,
                        "format": "json",
                        "srlimit": 2,
                    },
                    timeout=aiohttp.ClientTimeout(total=6),
                ) as response:
                    if response.status != 200:
                        return found
                    data = await response.json()
                    for hit in data.get("query", {}).get("search", []):
                        title = hit.get("title", "")
                        snippet = BeautifulSoup(hit.get("snippet", ""), "html.parser").get_text(" ", strip=True)
                        if title and snippet:
                            slug = title.replace(" ", "_")
                            found.append({
                                "title": f"Wikipedia: {title}",
                                "source_type": "wikipedia_context",
                                "content": snippet,
                                "url": f"https://en.wikipedia.org/wiki/{slug}",
                            })
            except Exception as e:
                logger.warning("Wikipedia API failed for %s: %s", query, e)
            return found

        async def fetch_osm_local_pois(session: aiohttp.ClientSession) -> List[Dict[str, Any]]:
            """Free hyper-local competitor & footfall lookup via Nominatim + Overpass."""
            found: List[Dict[str, Any]] = []
            comp_tags, anchor_tags = self._detect_poi_tags(combined_text)
            if not market_phrase and not re.search(r"\b\d{5,6}\b", startup_idea):
                return found

            geo_candidates = []
            if market_phrase:
                geo_candidates.append(market_phrase)
                parts = [p.strip() for p in re.split(r"[,]+", market_phrase) if p.strip()]
                if len(parts) > 1:
                    geo_candidates.append(" ".join(parts[-2:]))
            pin_match = re.search(r"\b\d{5,6}\b", combined_text)
            if pin_match:
                geo_candidates.append(pin_match.group(0))

            lat = lon = None
            display_name = market_phrase
            for gq in geo_candidates:
                try:
                    async with session.get(
                        "https://nominatim.openstreetmap.org/search",
                        params={"q": gq, "format": "json", "limit": 1},
                        timeout=aiohttp.ClientTimeout(total=5),
                    ) as resp:
                        if resp.status == 200:
                            arr = await resp.json()
                            if arr:
                                lat = float(arr[0]["lat"])
                                lon = float(arr[0]["lon"])
                                display_name = arr[0].get("display_name", gq)
                                break
                except Exception:
                    continue

            if lat is None or lon is None:
                return found

            osm_url = f"https://www.openstreetmap.org/#map=14/{lat:.4f}/{lon:.4f}"
            found.append({
                "title": f"Geographic Area Verified: {display_name[:80]}",
                "source_type": "local_osm_context",
                "content": f"Resolved target geography '{display_name}' at coordinates ({lat:.4f}, {lon:.4f}).",
                "url": osm_url,
            })
            if not comp_tags:
                return found

            overpass_q = (
                f'[out:json][timeout:6];'
                f'(node["amenity"~"cafe|fast_food"](around:1800,{lat},{lon});'
                f'node["shop"~"coffee|bakery"](around:1800,{lat},{lon});'
                f'node["amenity"~"college|university|hospital"](around:1800,{lat},{lon}););'
                f'out body 40;'
            )
            try:
                async with session.post(
                    "https://overpass-api.de/api/interpreter",
                    data={"data": overpass_q},
                    timeout=aiohttp.ClientTimeout(total=8),
                ) as ov_resp:
                    if ov_resp.status == 200:
                        elements = (await ov_resp.json()).get("elements", [])
                        competitors = []
                        anchors = []
                        for el in elements:
                            tags = el.get("tags", {})
                            name = tags.get("name")
                            amenity = tags.get("amenity") or tags.get("shop") or "POI"
                            if amenity in {"cafe", "fast_food", "coffee", "bakery"}:
                                competitors.append(f"{name or 'Unnamed'} ({amenity})")
                            else:
                                anchors.append(f"{name or amenity}")
                        summary_parts = [
                            f"OpenStreetMap scan within 1.8km of {display_name} ({lat:.4f}, {lon:.4f}):",
                            f"Found {len(competitors)} mapped cafes/coffee/bakery venues",
                            f"and {len(anchors)} mapped campus/hospital footfall anchors.",
                        ]
                        if competitors:
                            summary_parts.append("Sample mapped nearby venues: " + ", ".join(competitors[:10]) + ".")
                        if anchors:
                            summary_parts.append("Sample nearby anchors: " + ", ".join(anchors[:8]) + ".")
                        found.append({
                            "title": f"Local POI & Competitor Map ({market_phrase or 'Target Area'})",
                            "source_type": "local_osm_poi",
                            "content": " ".join(summary_parts),
                            "url": osm_url,
                        })
            except Exception as e:
                logger.warning("Overpass POI query failed: %r", e)
            return found

        async def fetch_serper(session: aiohttp.ClientSession) -> List[Dict[str, Any]]:
            if not settings.serper_api_key:
                return []
            found: List[Dict[str, Any]] = []
            try:
                async with session.post(
                    "https://google.serper.dev/search",
                    headers={"X-API-KEY": settings.serper_api_key, "Content-Type": "application/json"},
                    json={"q": f"{idea_keywords} {market_phrase}".strip(), "gl": gl.lower(), "num": 5},
                    timeout=aiohttp.ClientTimeout(total=6),
                ) as resp:
                    if resp.status == 200:
                        data = await resp.json()
                        for org in data.get("organic", [])[:5]:
                            found.append({
                                "title": org.get("title", "Google Search Result"),
                                "source_type": "serper_web_search",
                                "content": org.get("snippet", ""),
                                "url": org.get("link", ""),
                            })
                        for place in data.get("places", [])[:4]:
                            found.append({
                                "title": f"Local Place: {place.get('title', 'Business')}",
                                "source_type": "serper_places",
                                "content": f"{place.get('address', '')} · Rating {place.get('rating', 'N/A')} ({place.get('ratingCount', 0)} reviews) · {place.get('category', '')}",
                                "url": "",
                            })
            except Exception as e:
                logger.warning("Serper search failed: %s", e)
            return found

        async def fetch_tavily(session: aiohttp.ClientSession) -> List[Dict[str, Any]]:
            if not settings.tavily_api_key:
                return []
            found: List[Dict[str, Any]] = []
            try:
                async with session.post(
                    "https://api.tavily.com/search",
                    json={
                        "api_key": settings.tavily_api_key,
                        "query": f"{idea_keywords} {market_phrase} competitors pricing".strip(),
                        "max_results": 5,
                    },
                    timeout=aiohttp.ClientTimeout(total=7),
                ) as resp:
                    if resp.status == 200:
                        data = await resp.json()
                        for res in data.get("results", [])[:5]:
                            found.append({
                                "title": res.get("title", "Tavily Research"),
                                "source_type": "tavily_web_search",
                                "content": (res.get("content") or "")[:600],
                                "url": res.get("url", ""),
                            })
            except Exception as e:
                logger.warning("Tavily search failed: %s", e)
            return found

        try:
            async with aiohttp.ClientSession(headers=self.headers) as session:
                tasks = (
                    [fetch_gnews(session, q) for q in news_queries]
                    + [fetch_wiki(session, q) for q in wiki_queries if q]
                    + [fetch_osm_local_pois(session), fetch_serper(session), fetch_tavily(session)]
                )
                results_per_query = await asyncio.gather(*tasks, return_exceptions=False)
                for items in results_per_query:
                    for item in items:
                        href = item.get("url", "") or item.get("title", "")
                        if href not in seen_urls:
                            seen_urls.add(href)
                            knowledge_chunks.append(item)
        except Exception as e:
            logger.warning("Live market collection failed: %s", e)

        if knowledge_chunks:
            return knowledge_chunks

        scope = f"{startup_idea[:120]}" + (f" in {market_phrase}" if market_phrase else "")
        return [
            {
                "title": f"Market Demand Context: {startup_idea[:48]}",
                "source_type": "baseline_context",
                "content": f"Evaluate bottom-up demand, target buyer urgency, and adoption triggers for: {scope}.",
                "url": "",
            },
            {
                "title": "Competitive Landscape & Alternatives",
                "source_type": "baseline_context",
                "content": f"Compare incumbent tools, manual workarounds, pricing tiers, and switching costs for {industry_phrase or 'this category'}.",
                "url": "",
            },
            {
                "title": "Unit Economics & Execution Risk",
                "source_type": "baseline_context",
                "content": "Validate willingness to pay through early pilot commitments, realistic CAC by channel, gross margin, and regulatory or technical bottlenecks.",
                "url": "",
            },
        ]
