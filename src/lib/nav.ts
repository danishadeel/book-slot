import {
  CalendarCheck,
  CalendarPlus,
  ChartColumn,
  LandPlot,
  LayoutGrid,
  Settings,
  Tags,
  UserCog,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "./types";

export type NavItem = { href: string; label: string; icon: LucideIcon };

const book: NavItem = { href: "/book", label: "Book a court", icon: CalendarPlus };
const bookings: NavItem = { href: "/bookings", label: "Bookings", icon: CalendarCheck };
const desk: NavItem = { href: "/desk", label: "Front desk", icon: LayoutGrid };
const dashboard: NavItem = { href: "/dashboard", label: "Dashboard", icon: ChartColumn };
const courts: NavItem = { href: "/courts", label: "Courts & hours", icon: LandPlot };
const prices: NavItem = { href: "/prices", label: "Prices", icon: Tags };
const players: NavItem = { href: "/players", label: "Players", icon: Users };
const staff: NavItem = { href: "/staff", label: "Staff", icon: UserCog };
const settings: NavItem = { href: "/settings", label: "Club settings", icon: Settings };
const account: NavItem = { href: "/account", label: "My account", icon: UserRound };

export const navByRole: Record<Role, NavItem[]> = {
  player: [book, { ...bookings, label: "My bookings" }, account],
  staff: [desk, bookings, players, account],
  admin: [desk, bookings, dashboard, courts, prices, players, staff, settings, account],
};

export const homeByRole: Record<Role, string> = {
  player: "/book",
  staff: "/desk",
  admin: "/desk",
};

export const roleLabels: Record<Role, string> = {
  player: "Player",
  staff: "Front desk",
  admin: "Admin",
};
