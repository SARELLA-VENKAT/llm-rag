"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import styles from "@/app/app-shell.module.css";

const NAV_ITEMS = [
	{ label: "Overview", href: "/dashboard", icon: "01" },
	{ label: "Check an idea", href: "/analyze", icon: "02" },
	{ label: "Reports", href: "/reports", icon: "03" },
	{ label: "Settings", href: "/settings", icon: "04" },
];

export default function Sidebar() {
	const pathname = usePathname();

	return (
		<aside className={styles.sidebar}>
			<div>
				<Link
					href="/"
					className={styles.brand}
					aria-label="LR Engine home"
				>
					<span className={styles.brandMark}>L.</span>
					<span className={styles.brandText}>
						<strong>LR Engine</strong>
						<span>FEASIBILITY / RAG</span>
					</span>
				</Link>
				<nav className={styles.nav} aria-label="Workspace navigation">
					{NAV_ITEMS.map((item) => (
						<Link
							key={item.href}
							href={item.href}
							className={`${styles.navLink} ${
								pathname === item.href ||
								pathname.startsWith(item.href + "/")
									? styles.navLinkActive
									: ""
							}`}
						>
							<span className={styles.navIcon}>{item.icon}</span>
							<span>{item.label}</span>
						</Link>
					))}
				</nav>
			</div>
			<div className={styles.sidebarFoot}>
				<div className={styles.sidebarNote}>
					Private workspace
					<br />
					API keys are encrypted before storage.
				</div>
				<button
					className={styles.signOut}
					onClick={() => signOut({ callbackUrl: "/login" })}
				>
					Sign out
				</button>
			</div>
		</aside>
	);
}
