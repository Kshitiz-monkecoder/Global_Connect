import {
  Award,
  Map,
  Headphones,
  ShieldCheck,
  Users,
  UsersRound,
  Heart,
  Mountain,
  Gem,
  Palmtree,
  Backpack,
  Briefcase,
  Ship,
  Car,
  Binoculars,
  Hotel,
  UtensilsCrossed,
  UserRound,
  FileCheck2,
  MapPin,
  Phone,
  Mail,
  Send,
  Search,
  Calendar,
  Menu,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Star,
  ThumbsUp,
  Trophy,
  Globe,
  Building2,
  Home,
  Clock,
  Tag,
  Lock,
  BedDouble,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  LogOut,
  ChartColumn,
  Check,
  Zap,
  BookUser,
  CircleDollarSign,
  LayoutDashboard,
  Package,
  CreditCard,
  FileText,
  CircleHelp,
  Settings,
  Ellipsis,
  Filter,
  Bookmark,
  Pause,
  Ticket,
  Plane,
  Wallet,
  Smartphone,
  TrendingUp,
  TrendingDown,
  TriangleAlert,
  MessageSquare,
  Plus,
  Minus,
  Download,
  Images,
  Play,
  Train,
  CableCar,
  Landmark,
  ArrowLeftRight,
  ArrowUpDown,
  SlidersHorizontal,
  Bell,
  Info,
  Percent,
  Pencil,
  ArrowUp,
  ArrowDown,
  Trash2,
  Upload,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

/**
 * lucide-react no longer ships branded social-network glyphs (trademark
 * reasons), so the handful we need are defined here as lightweight,
 * lucide-compatible SVG components (same `size`/`className` props).
 */
function createSocialIcon(paths: string): LucideIcon {
  const IconComponent = ({ size = 20, className, ...rest }: LucideProps) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      {...rest}
      dangerouslySetInnerHTML={{ __html: paths }}
    />
  );
  IconComponent.displayName = "SocialIcon";
  return IconComponent as unknown as LucideIcon;
}

const Instagram = createSocialIcon(
  '<path d="M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.72 3.72 0 0 1-1.38-.9 3.72 3.72 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.21 8.8 2.2 12 2.2Zm0 1.8c-3.15 0-3.5.01-4.73.07-.97.04-1.5.21-1.85.34-.46.18-.79.39-1.14.74-.35.35-.56.68-.74 1.14-.13.35-.3.88-.34 1.85-.06 1.23-.07 1.58-.07 4.73s.01 3.5.07 4.73c.04.97.21 1.5.34 1.85.18.46.39.79.74 1.14.35.35.68.56 1.14.74.35.13.88.3 1.85.34 1.23.06 1.58.07 4.73.07s3.5-.01 4.73-.07c.97-.04 1.5-.21 1.85-.34.46-.18.79-.39 1.14-.74.35-.35.56-.68.74-1.14.13-.35.3-.88.34-1.85.06-1.23.07-1.58.07-4.73s-.01-3.5-.07-4.73c-.04-.97-.21-1.5-.34-1.85a3.06 3.06 0 0 0-.74-1.14 3.06 3.06 0 0 0-1.14-.74c-.35-.13-.88-.3-1.85-.34-1.23-.06-1.58-.07-4.73-.07Zm0 3.06a4.94 4.94 0 1 1 0 9.88 4.94 4.94 0 0 1 0-9.88Zm0 1.8a3.14 3.14 0 1 0 0 6.28 3.14 3.14 0 0 0 0-6.28Zm5.14-1.99a1.15 1.15 0 1 1-2.3 0 1.15 1.15 0 0 1 2.3 0Z"/>'
);

const Facebook = createSocialIcon(
  '<path d="M13.5 21v-7.9h2.65l.4-3.08h-3.05V8.06c0-.89.25-1.5 1.52-1.5h1.63V3.8c-.28-.04-1.25-.12-2.37-.12-2.35 0-3.96 1.43-3.96 4.06v2.27H7.66v3.08h2.66V21h3.18Z"/>'
);

const Youtube = createSocialIcon(
  '<path d="M21.58 7.2a2.75 2.75 0 0 0-1.93-1.95C17.9 4.8 12 4.8 12 4.8s-5.9 0-7.65.45A2.75 2.75 0 0 0 2.42 7.2 28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.8 2.75 2.75 0 0 0 1.93 1.95c1.75.45 7.65.45 7.65.45s5.9 0 7.65-.45a2.75 2.75 0 0 0 1.93-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.8ZM10 15.2V8.8L15.5 12 10 15.2Z"/>'
);

const Twitter = createSocialIcon(
  '<path d="M21.5 6.28a8.3 8.3 0 0 1-2.36.65 4.1 4.1 0 0 0 1.8-2.27c-.8.47-1.68.82-2.62 1a4.12 4.12 0 0 0-7.02 3.76A11.7 11.7 0 0 1 2.9 5.1a4.12 4.12 0 0 0 1.28 5.5 4.08 4.08 0 0 1-1.87-.52v.05a4.12 4.12 0 0 0 3.3 4.04c-.6.16-1.24.19-1.86.07a4.13 4.13 0 0 0 3.85 2.86A8.27 8.27 0 0 1 2 18.77a11.65 11.65 0 0 0 6.31 1.85c7.57 0 11.71-6.27 11.71-11.71l-.01-.53a8.36 8.36 0 0 0 2.05-2.13c-.75.33-1.55.55-2.39.65Z"/>'
);

const Linkedin = createSocialIcon(
  '<path d="M6.94 8.5H3.56V20.5h3.38V8.5ZM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.5 20.5v-6.63c0-3.54-1.89-5.19-4.41-5.19-2.03 0-2.94 1.12-3.44 1.9V8.5H9.27c.04.96 0 12 0 12h3.38v-6.7c0-.36.03-.72.13-.98.29-.72.95-1.47 2.06-1.47 1.45 0 2.03 1.11 2.03 2.73v6.42h3.63Z"/>'
);

/**
 * Multi-colour provider marks for the auth screens. Unlike the social
 * glyphs above these keep their own brand fills, so they can't reuse
 * `createSocialIcon` (which forces `fill="currentColor"`).
 */
function createBrandIcon(paths: string): LucideIcon {
  const IconComponent = ({ size = 20, className, ...rest }: LucideProps) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      {...rest}
      dangerouslySetInnerHTML={{ __html: paths }}
    />
  );
  IconComponent.displayName = "BrandIcon";
  return IconComponent as unknown as LucideIcon;
}

const Google = createBrandIcon(
  '<path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"/>' +
    '<path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"/>' +
    '<path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a11.86 11.86 0 0 0 0 10.76l3.98-3.09Z"/>' +
    '<path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"/>'
);

const WhatsApp = createSocialIcon(
  '<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.09c-.25.69-1.45 1.32-2 1.36-.55.05-1.06.25-3.55-.74-3.01-1.19-4.92-4.27-5.07-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37h.57c.18.01.43-.07.67.51.25.6.85 2.06.92 2.21.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.03 1.12 1 2.06 1.31 2.36 1.46.3.15.47.12.65-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.35.07.12.07.72-.18 1.41Z"/>'
);

export const iconMap: Record<string, LucideIcon> = {
  Award,
  Map,
  Headphones,
  ShieldCheck,
  Users,
  UsersRound,
  Heart,
  Mountain,
  Gem,
  Palmtree,
  Backpack,
  Briefcase,
  Ship,
  Car,
  Binoculars,
  Hotel,
  UtensilsCrossed,
  UserRound,
  FileCheck2,
  Instagram,
  Facebook,
  Youtube,
  Twitter,
  Linkedin,
  MapPin,
  Phone,
  Mail,
  Send,
  Search,
  Calendar,
  Menu,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Star,
  ThumbsUp,
  Trophy,
  Globe,
  Building2,
  Home,
  Clock,
  Tag,
  Lock,
  BedDouble,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  LogOut,
  ChartColumn,
  Check,
  Google,
  Zap,
  BookUser,
  CircleDollarSign,
  LayoutDashboard,
  Package,
  CreditCard,
  FileText,
  CircleHelp,
  Settings,
  Ellipsis,
  Filter,
  Bookmark,
  Pause,
  Ticket,
  Plane,
  Wallet,
  Smartphone,
  TrendingUp,
  TrendingDown,
  TriangleAlert,
  MessageSquare,
  WhatsApp,
  Plus,
  Minus,
  Download,
  Images,
  Play,
  Train,
  CableCar,
  Landmark,
  ArrowLeftRight,
  ArrowUpDown,
  SlidersHorizontal,
  Bell,
  Info,
  Percent,
  Pencil,
  ArrowUp,
  ArrowDown,
  Trash2,
  Upload,
};

export function getIcon(name: string): LucideIcon {
  return iconMap[name] ?? Star;
}
