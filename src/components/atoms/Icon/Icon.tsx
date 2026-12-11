import {
  ArrowPathIcon,
  ArrowDownTrayIcon,
  BookOpenIcon,
  CheckIcon,
  ClipboardDocumentIcon,
  CubeIcon,
  AtSymbolIcon,
  CheckCircleIcon,
  DevicePhoneMobileIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  GlobeAltIcon,
  HomeIcon,
  IdentificationIcon,
  LightBulbIcon,
  MagnifyingGlassIcon,
  PauseIcon,
  PaperAirplaneIcon,
  PlayIcon,
  RocketLaunchIcon,
  SparklesIcon,
  UserIcon,
  XMarkIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline';
import { ForwardRefExoticComponent, SVGProps } from 'react';

import type { graphql } from '@/queries/graphql';

const iconOptions = [
  'Book',
  'Check',
  'CheckCircle',
  'Copy',
  'Cross',
  'Document',
  'Download',
  'Email',
  'Home',
  'Lightbulb',
  'Package',
  'Pause',
  'Phone',
  'Profile',
  'Pencil',
  'Play',
  'Repo',
  'Retry',
  'Search',
  'Send',
  'Sparkles',
  'User',
  'Warning',
  'Website',
] as const;

type Icon = (typeof iconOptions)[number];

/* Hygraph's Icon enum has to stay a subset of the site's icons. A default
   type argument must satisfy its constraint, so an icon added in the CMS
   without one here fails the type check, rather than a link rendering with
   no icon. */
type CmsIcon<Value extends Icon = ReturnType<typeof graphql.scalar<'Icon'>>> =
  Value;

type Props = {
  icon: Icon;
  className?: string;
  isHidden?: boolean;
};

const iconMap: Record<
  Icon,
  ForwardRefExoticComponent<Omit<SVGProps<SVGSVGElement>, 'ref'>>
> = {
  Book: BookOpenIcon,
  Check: CheckIcon,
  CheckCircle: CheckCircleIcon,
  Copy: ClipboardDocumentIcon,
  Cross: XMarkIcon,
  Document: DocumentTextIcon,
  Download: ArrowDownTrayIcon,
  Email: AtSymbolIcon,
  Home: HomeIcon,
  Lightbulb: LightBulbIcon,
  Package: CubeIcon,
  Pause: PauseIcon,
  Phone: DevicePhoneMobileIcon,
  Profile: IdentificationIcon,
  Pencil: PencilSquareIcon,
  Play: PlayIcon,
  Repo: RocketLaunchIcon,
  Retry: ArrowPathIcon,
  Search: MagnifyingGlassIcon,
  Send: PaperAirplaneIcon,
  Sparkles: SparklesIcon,
  User: UserIcon,
  Warning: ExclamationTriangleIcon,
  Website: GlobeAltIcon,
};

const Icon = ({ icon, className, isHidden = true }: Props) => {
  const Component = iconMap[icon];

  return (
    <Component
      className={className}
      role="graphics-symbol"
      aria-label={icon}
      aria-hidden={isHidden}
    />
  );
};

export { Icon, iconOptions };
export type { CmsIcon, Props as IconProps };
