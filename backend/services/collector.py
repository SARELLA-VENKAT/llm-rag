"""
Information Collector Service.
Collects dedicated live data sources for all 6 feasibility dimensions:
1. market      -> Regional Google News market size/growth + World Bank Macro GDP indicator
2. customer    -> Hacker News Algolia discussions (customer pain/feedback) + consumer demand news
3. competitor  -> OpenStreetMap Nominatim local POI competitors + competitor/pricing news
4. business    -> Unit economics/margin news + Wikipedia business/industry benchmark
5. technical   -> GitHub open-source stack/tooling repos + Wikipedia technical concept
6. risk        -> Domain-specific regulatory/compliance/operational risk news
Plus optional Serper (Google Search + Places) and Tavily when API keys are set.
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

COMMON_TYPO_MAP = {
    "coffe": "coffee",
    "cofee": "coffee",
    "espressros": "espresso",
    "espreso": "espresso",
    "americanos": "americano",
    "balanagr": "balanagar",
    "hydrabad": "hyderabad",
    "banglore": "bangalore",
    "ecomerce": "ecommerce",
    "saass": "saas",
    "fintec": "fintech",
}


class InformationCollector:
    def __init__(self):
        self.headers = {
            "User-Agent": "LREngine/1.0 (https://github.com/SARELLA-VENKAT/llm-rag; feasibility-research)"
        }

    @staticmethod
    def _detect_region(text: str) -> Tuple[str, str, str, str, str]:
        lower = text.lower()
        if any(
            k in lower
            for k in (
                "india", "hyderabad", "bangalore", "bengaluru", "mumbai",
                "delhi", "chennai", "pune", "kolkata", "balanagar", "balanagr",
                "chintal", "telangana", "5000", "₹", "inr",
            )
        ):
            return ("en-IN", "IN", "IN:en", "IND", "India")
        if any(k in lower for k in ("uk", "united kingdom", "london", "manchester")):
            return ("en-GB", "GB", "GB:en", "GBR", "UK")
        if any(k in lower for k in ("canada", "toronto", "vancouver")):
            return ("en-CA", "CA", "CA:en", "CAN", "Canada")
        if any(k in lower for k in ("australia", "sydney", "melbourne")):
            return ("en-AU", "AU", "AU:en", "AUS", "Australia")
        return ("en-US", "US", "US:en", "USA", "US")

    @staticmethod
    def _clean_topic_words(startup_idea: str, industry: str = None) -> Tuple[str, str]:
        stop_words = {
            "i", "want", "wanna", "to", "start", "a", "an", "the", "of",
            "and", "all", "in", "area", "for", "with", "that", "is", "my",
            "platform", "app", "service", "business",
        }
        tokens = []
        for raw in startup_idea.strip().split():
            w = re.sub(r"[^a-zA-Z0-9]", "", raw).lower()
            w = COMMON_TYPO_MAP.get(w, w)
            if len(w) > 2 and w not in stop_words and not w.isdigit():
                if w not in tokens:
                    tokens.append(w)
        core = " ".join(tokens[:4]) if tokens else (industry or startup_idea[:40])
        lower_all = f"{core} {(industry or '').lower()}"
        if any(k in lower_all for k in ("coffee", "espresso", "americano", "cafe", "tea", "bakery")):
            return ("coffee shop cafe", "FSSAI food safety cafe")
        if any(k in lower_all for k in ("soc2", "cybersecurity", "security", "compliance", "audit")):
            return ("cloud compliance SaaS", "SOC2 GDPR cybersecurity compliance")
        if any(k in lower_all for k in ("clinic", "health", "medical", "ehr", "fhir")):
            return ("healthtech clinic AI", "HIPAA clinical data privacy regulation")
        if any(k in lower_all for k in ("fintech", "payment", "treasury", "banking")):
            return ("fintech payments SaaS", "financial compliance KYC RBI SEC risk")
        return (core, f"{core} regulation compliance risk")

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
        Concurrently collects dedicated live evidence for each of the 6 feasibility dimensions.
        """
        logger.info("Collecting 6-dimension market intelligence for: %s", startup_idea[:60])
        settings = get_settings()
        knowledge_chunks: List[Dict[str, Any]] = []
        seen_urls = set()

        combined_text = f"{startup_idea} {target_market or ''} {industry or ''}"
        hl, gl, ceid, iso3, country_name = self._detect_region(combined_text)
        core_topic, risk_topic = self._clean_topic_words(startup_idea, industry)

        market_phrase = (target_market or "").strip()
        for typo, fixed in COMMON_TYPO_MAP.items():
            market_phrase = re.sub(rf"\b{typo}\b", fixed, market_phrase, flags=re.I)

        city_match = re.search(
            r"\b(hyderabad|bangalore|bengaluru|mumbai|delhi|chennai|pune|kolkata|london|new york|san francisco|toronto|sydney)\b",
            combined_text,
            re.I,
        )
        city_name = city_match.group(1).title() if city_match else ""
        geo_scope = f"{city_name} {country_name}".strip()

        async def fetch_gnews(
            session: aiohttp.ClientSession, query: str, dimension: str, limit: int = 2
        ) -> List[Dict[str, Any]]:
            found: List[Dict[str, Any]] = []
            try:
                async with session.get(
                    "https://news.google.com/rss/search",
                    params={"q": query, "hl": hl, "gl": gl, "ceid": ceid},
                    timeout=aiohttp.ClientTimeout(total=6),
                ) as response:
                    if response.status != 200:
                        return found
                    root = ET.fromstring(await response.text())
                    for item in root.findall(".//item")[:limit]:
                        title = (item.findtext("title") or "").strip()
                        link = (item.findtext("link") or "").strip()
                        desc_raw = (item.findtext("description") or "").strip()
                        desc = BeautifulSoup(desc_raw, "html.parser").get_text(" ", strip=True)
                        pub = (item.findtext("pubDate") or "").strip()
                        if title:
                            found.append({
                                "title": title,
                                "source_type": "live_news_research",
                                "target_dimension": dimension,
                                "content": f"{title}. {desc} ({pub})".strip(),
                                "url": link,
                            })
            except Exception as e:
                logger.warning("Google News RSS failed for %s: %s", query, e)
            return found

        async def fetch_worldbank(session: aiohttp.ClientSession) -> List[Dict[str, Any]]:
            found: List[Dict[str, Any]] = []
            try:
                url = f"https://api.worldbank.org/v2/country/{iso3}/indicator/NY.GDP.MKTP.KD.ZG"
                async with session.get(
                    url, params={"format": "json", "per_page": 3}, timeout=aiohttp.ClientTimeout(total=5)
                ) as resp:
                    if resp.status == 200:
                        data = await resp.json()
                        if isinstance(data, list) and len(data) > 1 and data[1]:
                            pts = [
                                f"{row.get('date')}: {round(float(row['value']), 2)}%"
                                for row in data[1]
                                if row.get("value") is not None
                            ]
                            if pts:
                                found.append({
                                    "title": f"World Bank GDP Growth Benchmark ({country_name})",
                                    "source_type": "worldbank_macro_data",
                                    "target_dimension": "market",
                                    "content": f"Official World Bank real GDP annual growth for {country_name}: " + ", ".join(pts) + ".",
                                    "url": f"https://data.worldbank.org/country/{iso3}",
                                })
            except Exception as e:
                logger.warning("World Bank API failed: %s", e)
            return found

        async def fetch_hn_feedback(session: aiohttp.ClientSession) -> List[Dict[str, Any]]:
            found: List[Dict[str, Any]] = []
            try:
                async with session.get(
                    "https://hn.algolia.com/api/v1/search",
                    params={"query": core_topic, "tags": "story", "hitsPerPage": 3},
                    timeout=aiohttp.ClientTimeout(total=7),
                ) as resp:
                    if resp.status == 200:
                        hits = (await resp.json()).get("hits", [])
                        for hit in hits[:2]:
                            title = hit.get("title") or ""
                            oid = hit.get("objectID") or ""
                            pts = hit.get("points") or 0
                            comments = hit.get("num_comments") or 0
                            if title:
                                found.append({
                                    "title": f"Founder/Customer Thread: {title}",
                                    "source_type": "hn_customer_feedback",
                                    "target_dimension": "customer",
                                    "content": f"Hacker News community discussion ({pts} points, {comments} comments) on {title}.",
                                    "url": hit.get("url") or f"https://news.ycombinator.com/item?id={oid}",
                                })
            except Exception as e:
                logger.warning("HN Algolia failed: %s", e)
            return found

        async def fetch_github_tech(session: aiohttp.ClientSession) -> List[Dict[str, Any]]:
            found: List[Dict[str, Any]] = []
            try:
                tech_q = f"{core_topic} software" if "saas" not in core_topic else core_topic
                if "coffee" in core_topic:
                    tech_q = "coffee pos inventory management"
                async with session.get(
                    "https://api.github.com/search/repositories",
                    params={"q": tech_q, "sort": "stars", "per_page": 3},
                    timeout=aiohttp.ClientTimeout(total=5),
                ) as resp:
                    if resp.status == 200:
                        items = (await resp.json()).get("items", [])
                        for repo in items[:2]:
                            found.append({
                                "title": f"Open-Source Stack: {repo.get('full_name')}",
                                "source_type": "github_tech_stack",
                                "target_dimension": "technical",
                                "content": f"{repo.get('description') or 'Open-source implementation'} (Language: {repo.get('language') or 'N/A'}, Stars: {repo.get('stargazers_count', 0)}).",
                                "url": repo.get("html_url", ""),
                            })
            except Exception as e:
                logger.warning("GitHub API failed: %s", e)
            return found

        async def fetch_wiki(
            session: aiohttp.ClientSession, query: str, dimension: str
        ) -> List[Dict[str, Any]]:
            found: List[Dict[str, Any]] = []
            try:
                async with session.get(
                    "https://en.wikipedia.org/w/api.php",
                    params={"action": "query", "list": "search", "srsearch": query, "format": "json", "srlimit": 2},
                    timeout=aiohttp.ClientTimeout(total=5),
                ) as response:
                    if response.status == 200:
                        for hit in (await response.json()).get("query", {}).get("search", [])[:1]:
                            title = hit.get("title", "")
                            snippet = BeautifulSoup(hit.get("snippet", ""), "html.parser").get_text(" ", strip=True)
                            if title and snippet:
                                found.append({
                                    "title": f"Wikipedia: {title}",
                                    "source_type": "wikipedia_context",
                                    "target_dimension": dimension,
                                    "content": snippet,
                                    "url": f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}",
                                })
            except Exception as e:
                logger.warning("Wikipedia API failed for %s: %s", query, e)
            return found

        async def fetch_nominatim_competitors(session: aiohttp.ClientSession) -> List[Dict[str, Any]]:
            found: List[Dict[str, Any]] = []
            if not market_phrase and not city_name:
                return found

            geo_q = f"{city_name or market_phrase} {country_name}".strip()
            lat = lon = None
            display_name = market_phrase or geo_q
            try:
                async with session.get(
                    "https://nominatim.openstreetmap.org/search",
                    params={"q": market_phrase or geo_q, "format": "json", "limit": 1},
                    timeout=aiohttp.ClientTimeout(total=5),
                ) as resp:
                    if resp.status == 200:
                        arr = await resp.json()
                        if arr:
                            lat = float(arr[0]["lat"])
                            lon = float(arr[0]["lon"])
                            display_name = arr[0].get("display_name", display_name)
            except Exception:
                pass

            if lat is not None and lon is not None:
                found.append({
                    "title": f"Local Geography Verified: {display_name[:75]}",
                    "source_type": "local_osm_context",
                    "target_dimension": "competitor",
                    "content": f"Verified target market area '{display_name}' at coordinates ({lat:.4f}, {lon:.4f}).",
                    "url": f"https://www.openstreetmap.org/#map=14/{lat:.4f}/{lon:.4f}",
                })

            poi_term = "cafe" if "coffee" in core_topic else core_topic.split()[0]
            try:
                poi_params: Dict[str, Any] = {
                    "q": f"{poi_term} {city_name or market_phrase}".strip(),
                    "format": "json",
                    "limit": 6,
                }
                if lat is not None and lon is not None:
                    poi_params["viewbox"] = f"{lon - 0.05:.4f},{lat + 0.05:.4f},{lon + 0.05:.4f},{lat - 0.05:.4f}"
                async with session.get(
                    "https://nominatim.openstreetmap.org/search",
                    params=poi_params,
                    timeout=aiohttp.ClientTimeout(total=5),
                ) as poi_resp:
                    if poi_resp.status == 200:
                        places = await poi_resp.json()
                        names = [
                            f"{p.get('name') or 'Venue'} ({p.get('type', 'place')})"
                            for p in places
                            if p.get("name")
                        ]
                        if names:
                            found.append({
                                "title": f"Local Mapped Competitors near {city_name or market_phrase}",
                                "source_type": "local_osm_competitors",
                                "target_dimension": "competitor",
                                "content": f"OpenStreetMap places matching '{poi_term}' near {city_name or market_phrase}: " + ", ".join(names[:6]) + ".",
                                "url": f"https://www.openstreetmap.org/search?query={poi_term}%20{city_name or market_phrase}",
                            })
            except Exception as e:
                logger.warning("Nominatim POI search failed: %s", e)
            return found

        async def fetch_serper(session: aiohttp.ClientSession) -> List[Dict[str, Any]]:
            if not settings.serper_api_key:
                return []
            found: List[Dict[str, Any]] = []
            try:
                async with session.post(
                    "https://google.serper.dev/search",
                    headers={"X-API-KEY": settings.serper_api_key, "Content-Type": "application/json"},
                    json={"q": f"{core_topic} {market_phrase}".strip(), "gl": gl.lower(), "num": 5},
                    timeout=aiohttp.ClientTimeout(total=6),
                ) as resp:
                    if resp.status == 200:
                        data = await resp.json()
                        for org in data.get("organic", [])[:4]:
                            found.append({
                                "title": org.get("title", "Google Search Result"),
                                "source_type": "serper_web_search",
                                "target_dimension": "market",
                                "content": org.get("snippet", ""),
                                "url": org.get("link", ""),
                            })
                        for place in data.get("places", [])[:4]:
                            found.append({
                                "title": f"Google Place: {place.get('title', 'Business')}",
                                "source_type": "serper_places",
                                "target_dimension": "competitor",
                                "content": f"{place.get('address', '')} · Rating {place.get('rating', 'N/A')} ({place.get('ratingCount', 0)} reviews)",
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
                        "query": f"{core_topic} {market_phrase} customer pricing competitors".strip(),
                        "max_results": 5,
                    },
                    timeout=aiohttp.ClientTimeout(total=7),
                ) as resp:
                    if resp.status == 200:
                        for res in (await resp.json()).get("results", [])[:4]:
                            found.append({
                                "title": res.get("title", "Tavily Research"),
                                "source_type": "tavily_web_search",
                                "target_dimension": "customer",
                                "content": (res.get("content") or "")[:600],
                                "url": res.get("url", ""),
                            })
            except Exception as e:
                logger.warning("Tavily search failed: %s", e)
            return found

        try:
            async with aiohttp.ClientSession(headers=self.headers) as session:
                tasks = [
                    # 1. Market Fit
                    fetch_gnews(session, f"{core_topic} market size growth {country_name}", "market", 2),
                    fetch_worldbank(session),
                    # 2. Customer Need & Feedback
                    fetch_gnews(session, f"{core_topic} consumer demand trends {country_name}", "customer", 2),
                    fetch_hn_feedback(session),
                    # 3. Competition
                    fetch_gnews(session, f"{core_topic} competitors chains {geo_scope}", "competitor", 2),
                    fetch_nominatim_competitors(session),
                    # 4. Business Model & Unit Economics
                    fetch_gnews(session, f"{core_topic} profit margin pricing cost {country_name}", "business", 2),
                    fetch_wiki(session, core_topic, "business"),
                    # 5. Technical / Buildability
                    fetch_github_tech(session),
                    fetch_wiki(session, "espresso machine" if "coffee" in core_topic else f"{core_topic} technology", "technical"),
                    # 6. Regulatory & Operational Risks
                    fetch_gnews(session, f"{risk_topic} {country_name}", "risk", 2),
                    # Optional paid search upgrades
                    fetch_serper(session),
                    fetch_tavily(session),
                ]
                results_per_query = await asyncio.gather(*tasks, return_exceptions=False)
                for items in results_per_query:
                    for item in items:
                        dedup_key = f"{item.get('target_dimension')}|{item.get('url') or item.get('title')}"
                        if dedup_key not in seen_urls:
                            seen_urls.add(dedup_key)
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
                "target_dimension": "market",
                "content": f"Evaluate bottom-up demand, target buyer urgency, and adoption triggers for: {scope}.",
                "url": "",
            },
            {
                "title": "Competitive Landscape & Alternatives",
                "source_type": "baseline_context",
                "target_dimension": "competitor",
                "content": f"Compare incumbent tools, manual workarounds, pricing tiers, and switching costs for {industry or 'this category'}.",
                "url": "",
            },
            {
                "title": "Unit Economics & Execution Risk",
                "source_type": "baseline_context",
                "target_dimension": "business",
                "content": "Validate willingness to pay through early pilot commitments, realistic CAC by channel, gross margin, and regulatory bottlenecks.",
                "url": "",
            },
        ]
