import {
  ArrowPathIcon,
  ArrowDownTrayIcon,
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
  QuestionMarkCircleIcon,
  RocketLaunchIcon,
  SparklesIcon,
  UserIcon,
  XMarkIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline';
import { ForwardRefExoticComponent, SVGProps } from 'react';

const iconOptions = [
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
  'Question',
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

type Props = {
  icon: Icon;
  className?: string;
  isHidden?: boolean;
};

const iconMap: Record<
  Icon,
  ForwardRefExoticComponent<Omit<SVGProps<SVGSVGElement>, 'ref'>>
> = {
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
  Question: QuestionMarkCircleIcon,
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
export type { Props as IconProps };
