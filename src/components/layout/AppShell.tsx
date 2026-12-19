"use client";

import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Dropdown, Offcanvas } from "react-bootstrap";
import { ChevronDown, LogOut, Menu, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { CLUB_NAME } from "@/lib/club";
import { homeByRole, navByRole } from "@/lib/nav";
import { Avatar } from "@/components/ui/Avatar";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useUser } from "./UserProvider";
import styles from "./AppShell.module.scss";

/** Phones show a bottom tab bar with this many items; the rest sit behind "More". */
const TABS = 4;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const nav = navByRole[user.role];
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const tabs = nav.length > TABS ? nav.slice(0, TABS - 1) : nav;
  const hasMore = nav.length > TABS;

  const signOut = async () => {
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className={styles.shell}>
      <a href="#main" className="visually-hidden-focusable position-absolute top-0 start-0 m-2 btn btn-primary rounded-pill z-3">
        Skip to content
      </a>

      <aside className={styles.sidebar}>
        <Link href={homeByRole[user.role]} className={styles.logo}>
          <Logo size={34} />
          <span>{CLUB_NAME}</span>
        </Link>
        <nav className={styles.nav} aria-label="Main">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${isActive(item.href) ? styles.active : ""}`}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <button className={styles.navLink} onClick={signOut}>
          <LogOut size={20} strokeWidth={1.9} aria-hidden="true" /> Sign out
        </button>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <Link href={homeByRole[user.role]} className={`${styles.mobileBrand} d-lg-none`}>
            <Logo size={32} />
            <span>{CLUB_NAME}</span>
          </Link>
          <div className="ms-auto d-flex align-items-center gap-2">
            <ThemeToggle />
            <Dropdown align="end">
              <Dropdown.Toggle as="button" className={`${styles.user} dropdown-toggle-noarrow`} aria-label="Account menu">
                <Avatar name={user.name} src={user.image} size={36} />
                <span className="d-none d-md-block">
                  <span className="d-block fw-semibold">{user.name}</span>
                  <small className="text-muted-pc">{user.subtitle}</small>
                </span>
                <ChevronDown size={16} className="text-muted-pc d-none d-md-block" aria-hidden="true" />
              </Dropdown.Toggle>
              <Dropdown.Menu className="p-2">
                <Dropdown.Item as={Link} href="/account" className="d-flex align-items-center gap-2 rounded-3">
                  <UserRound size={16} aria-hidden="true" /> My account
                </Dropdown.Item>
                <Dropdown.Divider />
                <Dropdown.Item onClick={signOut} className="d-flex align-items-center gap-2 rounded-3 text-danger">
                  <LogOut size={16} aria-hidden="true" /> Sign out
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </div>
        </header>
        <main id="main" tabIndex={-1} className={`${styles.content} outline-0`}>
          {children}
        </main>
      </div>

      <nav className={styles.tabbar} aria-label="Main">
        {tabs.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.tab} ${isActive(item.href) ? styles.active : ""}`}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              <Icon size={22} strokeWidth={1.9} aria-hidden="true" />
              <span>{item.label.replace("Book a court", "Book").replace("My bookings", "Bookings").replace("My account", "Account")}</span>
            </Link>
          );
        })}
        {hasMore && (
          <button className={styles.tab} onClick={() => setMenuOpen(true)}>
            <Menu size={22} strokeWidth={1.9} aria-hidden="true" />
            <span>More</span>
          </button>
        )}
      </nav>

      <Offcanvas show={menuOpen} onHide={() => setMenuOpen(false)} placement="bottom" className={styles.sheet}>
        <Offcanvas.Header closeButton>
          <Offcanvas.Title className="fw-bold">Menu</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="d-flex flex-column gap-1 pt-0">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`${styles.sheetLink} ${isActive(item.href) ? styles.active : ""}`}
              >
                <Icon size={20} aria-hidden="true" /> {item.label}
              </Link>
            );
          })}
          <button className={`${styles.sheetLink} border-0 bg-transparent text-start text-danger`} onClick={signOut}>
            <LogOut size={20} aria-hidden="true" /> Sign out
          </button>
        </Offcanvas.Body>
      </Offcanvas>
    </div>
  );
}
