// Ponto único de importação de ícones. Os nomes locais são estáveis: para trocar
// um ícone ou a biblioteca, basta alterar este arquivo. O caminho "dist/ssr"
// funciona em Server e Client Components.
//
// Todos os ícones saem no peso "duotone" por padrão (identidade visual do app);
// passe `weight` para sobrescrever pontualmente (ex.: weight="fill" no item ativo).
import type { Icon, IconProps } from '@phosphor-icons/react/dist/lib/types'

import { AlarmIcon as AlarmClockBase } from '@phosphor-icons/react/dist/ssr/Alarm'
import { WarningIcon as AlertTriangleBase } from '@phosphor-icons/react/dist/ssr/Warning'
import { ArrowDownIcon as ArrowDownBase } from '@phosphor-icons/react/dist/ssr/ArrowDown'
import { ArrowLeftIcon as ArrowLeftBase } from '@phosphor-icons/react/dist/ssr/ArrowLeft'
import { ArrowsLeftRightIcon as ArrowLeftRightBase } from '@phosphor-icons/react/dist/ssr/ArrowsLeftRight'
import { ArrowsLeftRightIcon as ArrowRightLeftBase } from '@phosphor-icons/react/dist/ssr/ArrowsLeftRight'
import { ArrowUpIcon as ArrowUpBase } from '@phosphor-icons/react/dist/ssr/ArrowUp'
import { ArrowsDownUpIcon as ArrowUpDownBase } from '@phosphor-icons/react/dist/ssr/ArrowsDownUp'
import { BabyIcon as BabyBase } from '@phosphor-icons/react/dist/ssr/Baby'
import { MoneyIcon as BanknoteBase } from '@phosphor-icons/react/dist/ssr/Money'
import { ChartBarIcon as BarChart3Base } from '@phosphor-icons/react/dist/ssr/ChartBar'
import { BellIcon as BellBase } from '@phosphor-icons/react/dist/ssr/Bell'
import { BellSlashIcon as BellOffBase } from '@phosphor-icons/react/dist/ssr/BellSlash'
import { BookOpenIcon as BookOpenBase } from '@phosphor-icons/react/dist/ssr/BookOpen'
import { BriefcaseIcon as BriefcaseBase } from '@phosphor-icons/react/dist/ssr/Briefcase'
import { BugIcon as BugBase } from '@phosphor-icons/react/dist/ssr/Bug'
import { BuildingsIcon as Building2Base } from '@phosphor-icons/react/dist/ssr/Buildings'
import { BusIcon as BusBase } from '@phosphor-icons/react/dist/ssr/Bus'
import { CalculatorIcon as CalculatorBase } from '@phosphor-icons/react/dist/ssr/Calculator'
import { CalendarDotsIcon as CalendarDaysBase } from '@phosphor-icons/react/dist/ssr/CalendarDots'
import { CalendarIcon as CalendarIconBase } from '@phosphor-icons/react/dist/ssr/Calendar'
import { CameraIcon as CameraBase } from '@phosphor-icons/react/dist/ssr/Camera'
import { CarIcon as CarBase } from '@phosphor-icons/react/dist/ssr/Car'
import { CheckIcon as CheckBase } from '@phosphor-icons/react/dist/ssr/Check'
import { ChecksIcon as CheckCheckBase } from '@phosphor-icons/react/dist/ssr/Checks'
import { CheckCircleIcon as CheckCircleBase } from '@phosphor-icons/react/dist/ssr/CheckCircle'
import { CaretDownIcon as ChevronDownBase } from '@phosphor-icons/react/dist/ssr/CaretDown'
import { CaretRightIcon as ChevronRightBase } from '@phosphor-icons/react/dist/ssr/CaretRight'
import { WarningCircleIcon as CircleAlertBase } from '@phosphor-icons/react/dist/ssr/WarningCircle'
import { CoinsIcon as CoinsBase } from '@phosphor-icons/react/dist/ssr/Coins'
import { CreditCardIcon as CreditCardBase } from '@phosphor-icons/react/dist/ssr/CreditCard'
import { CurrencyDollarIcon as DollarSignBase } from '@phosphor-icons/react/dist/ssr/CurrencyDollar'
import { DownloadSimpleIcon as DownloadBase } from '@phosphor-icons/react/dist/ssr/DownloadSimple'
import { BarbellIcon as DumbbellBase } from '@phosphor-icons/react/dist/ssr/Barbell'
import { EyeIcon as EyeBase } from '@phosphor-icons/react/dist/ssr/Eye'
import { EyeSlashIcon as EyeOffBase } from '@phosphor-icons/react/dist/ssr/EyeSlash'
import { FileTextIcon as FileTextBase } from '@phosphor-icons/react/dist/ssr/FileText'
import { FlagIcon as FlagBase } from '@phosphor-icons/react/dist/ssr/Flag'
import { FolderOpenIcon as FolderOpenBase } from '@phosphor-icons/react/dist/ssr/FolderOpen'
import { GameControllerIcon as Gamepad2Base } from '@phosphor-icons/react/dist/ssr/GameController'
import { GiftIcon as GiftBase } from '@phosphor-icons/react/dist/ssr/Gift'
import { GraduationCapIcon as GraduationCapBase } from '@phosphor-icons/react/dist/ssr/GraduationCap'
import { DotsSixVerticalIcon as GripVerticalBase } from '@phosphor-icons/react/dist/ssr/DotsSixVertical'
import { HeartbeatIcon as HeartPulseBase } from '@phosphor-icons/react/dist/ssr/Heartbeat'
import { HouseIcon as HomeBase } from '@phosphor-icons/react/dist/ssr/House'
import { InfoIcon as InfoBase } from '@phosphor-icons/react/dist/ssr/Info'
import { KeyIcon as KeyRoundBase } from '@phosphor-icons/react/dist/ssr/Key'
import { LaptopIcon as LaptopBase } from '@phosphor-icons/react/dist/ssr/Laptop'
import { SquaresFourIcon as LayoutDashboardBase } from '@phosphor-icons/react/dist/ssr/SquaresFour'
import { GridFourIcon as LayoutGridBase } from '@phosphor-icons/react/dist/ssr/GridFour'
import { CircleNotchIcon as LoaderCircleBase } from '@phosphor-icons/react/dist/ssr/CircleNotch'
import { LockKeyIcon as LockKeyholeBase } from '@phosphor-icons/react/dist/ssr/LockKey'
import { SignOutIcon as LogOutBase } from '@phosphor-icons/react/dist/ssr/SignOut'
import { EnvelopeIcon as MailBase } from '@phosphor-icons/react/dist/ssr/Envelope'
import { EnvelopeOpenIcon as MailCheckBase } from '@phosphor-icons/react/dist/ssr/EnvelopeOpen'
import { ListIcon as MenuBase } from '@phosphor-icons/react/dist/ssr/List'
import { MinusIcon as MinusBase } from '@phosphor-icons/react/dist/ssr/Minus'
import { MoonIcon as MoonBase } from '@phosphor-icons/react/dist/ssr/Moon'
import { PawPrintIcon as PawPrintBase } from '@phosphor-icons/react/dist/ssr/PawPrint'
import { PencilSimpleIcon as PencilBase } from '@phosphor-icons/react/dist/ssr/PencilSimple'
import { PhoneIcon as PhoneBase } from '@phosphor-icons/react/dist/ssr/Phone'
import { ChartPieIcon as PieChartBase } from '@phosphor-icons/react/dist/ssr/ChartPie'
import { PiggyBankIcon as PiggyBankBase } from '@phosphor-icons/react/dist/ssr/PiggyBank'
import { EyedropperIcon as PipetteBase } from '@phosphor-icons/react/dist/ssr/Eyedropper'
import { AirplaneIcon as PlaneBase } from '@phosphor-icons/react/dist/ssr/Airplane'
import { PlusIcon as PlusBase } from '@phosphor-icons/react/dist/ssr/Plus'
import { ReceiptIcon as ReceiptBase } from '@phosphor-icons/react/dist/ssr/Receipt'
import { RepeatIcon as RepeatBase } from '@phosphor-icons/react/dist/ssr/Repeat'
import { ArrowCounterClockwiseIcon as RotateCcwBase } from '@phosphor-icons/react/dist/ssr/ArrowCounterClockwise'
import { MagnifyingGlassIcon as SearchBase } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass'
import { PaperPlaneTiltIcon as SendBase } from '@phosphor-icons/react/dist/ssr/PaperPlaneTilt'
import { GearIcon as SettingsBase } from '@phosphor-icons/react/dist/ssr/Gear'
import { ShieldIcon as ShieldBase } from '@phosphor-icons/react/dist/ssr/Shield'
import { ShieldCheckIcon as ShieldCheckBase } from '@phosphor-icons/react/dist/ssr/ShieldCheck'
import { ShieldSlashIcon as ShieldOffBase } from '@phosphor-icons/react/dist/ssr/ShieldSlash'
import { TShirtIcon as ShirtBase } from '@phosphor-icons/react/dist/ssr/TShirt'
import { ShoppingCartIcon as ShoppingCartBase } from '@phosphor-icons/react/dist/ssr/ShoppingCart'
import { SlidersHorizontalIcon as SlidersHorizontalBase } from '@phosphor-icons/react/dist/ssr/SlidersHorizontal'
import { SparkleIcon as SparklesBase } from '@phosphor-icons/react/dist/ssr/Sparkle'
import { SunIcon as SunBase } from '@phosphor-icons/react/dist/ssr/Sun'
import { TagIcon as TagBase } from '@phosphor-icons/react/dist/ssr/Tag'
import { TagChevronIcon as TagsBase } from '@phosphor-icons/react/dist/ssr/TagChevron'
import { TargetIcon as TargetBase } from '@phosphor-icons/react/dist/ssr/Target'
import { TrashIcon as Trash2Base } from '@phosphor-icons/react/dist/ssr/Trash'
import { TrendDownIcon as TrendingDownBase } from '@phosphor-icons/react/dist/ssr/TrendDown'
import { TrendUpIcon as TrendingUpBase } from '@phosphor-icons/react/dist/ssr/TrendUp'
import { UploadSimpleIcon as UploadBase } from '@phosphor-icons/react/dist/ssr/UploadSimple'
import { UsersIcon as UsersBase } from '@phosphor-icons/react/dist/ssr/Users'
import { ForkKnifeIcon as UtensilsBase } from '@phosphor-icons/react/dist/ssr/ForkKnife'
import { WalletIcon as WalletBase } from '@phosphor-icons/react/dist/ssr/Wallet'
import { XIcon as XBase } from '@phosphor-icons/react/dist/ssr/X'
import { ArrowUpRightIcon as ArrowUpRightBase } from '@phosphor-icons/react/dist/ssr/ArrowUpRight'
import { ArrowDownRightIcon as ArrowDownRightBase } from '@phosphor-icons/react/dist/ssr/ArrowDownRight'
import { ChartLineUpIcon as ChartLineUpBase } from '@phosphor-icons/react/dist/ssr/ChartLineUp'
import { DotsThreeIcon as MoreHorizontalBase } from '@phosphor-icons/react/dist/ssr/DotsThree'
import { CaretUpDownIcon as ChevronsUpDownBase } from '@phosphor-icons/react/dist/ssr/CaretUpDown'
import { ArrowRightIcon as ArrowRightBase } from '@phosphor-icons/react/dist/ssr/ArrowRight'
import { GithubLogoIcon as GithubBase } from '@phosphor-icons/react/dist/ssr/GithubLogo'
import { DeviceMobileIcon as SmartphoneBase } from '@phosphor-icons/react/dist/ssr/DeviceMobile'
import { LightningIcon as ZapBase } from '@phosphor-icons/react/dist/ssr/Lightning'

export type { IconProps }

function duotone(Base: Icon, name: string) {
  function DuotoneIcon(props: IconProps) {
    return <Base weight="duotone" {...props} />
  }
  DuotoneIcon.displayName = name
  return DuotoneIcon
}

export const AlarmClock = duotone(AlarmClockBase, 'AlarmClock')
export const AlertTriangle = duotone(AlertTriangleBase, 'AlertTriangle')
export const ArrowDown = duotone(ArrowDownBase, 'ArrowDown')
export const ArrowLeft = duotone(ArrowLeftBase, 'ArrowLeft')
export const ArrowLeftRight = duotone(ArrowLeftRightBase, 'ArrowLeftRight')
export const ArrowRightLeft = duotone(ArrowRightLeftBase, 'ArrowRightLeft')
export const ArrowUp = duotone(ArrowUpBase, 'ArrowUp')
export const ArrowUpDown = duotone(ArrowUpDownBase, 'ArrowUpDown')
export const Baby = duotone(BabyBase, 'Baby')
export const Banknote = duotone(BanknoteBase, 'Banknote')
export const BarChart3 = duotone(BarChart3Base, 'BarChart3')
export const Bell = duotone(BellBase, 'Bell')
export const BellOff = duotone(BellOffBase, 'BellOff')
export const BookOpen = duotone(BookOpenBase, 'BookOpen')
export const Briefcase = duotone(BriefcaseBase, 'Briefcase')
export const Bug = duotone(BugBase, 'Bug')
export const Building2 = duotone(Building2Base, 'Building2')
export const Bus = duotone(BusBase, 'Bus')
export const Calculator = duotone(CalculatorBase, 'Calculator')
export const CalendarDays = duotone(CalendarDaysBase, 'CalendarDays')
export const CalendarIcon = duotone(CalendarIconBase, 'CalendarIcon')
export const Camera = duotone(CameraBase, 'Camera')
export const Car = duotone(CarBase, 'Car')
export const Check = duotone(CheckBase, 'Check')
export const CheckCheck = duotone(CheckCheckBase, 'CheckCheck')
export const CheckCircle = duotone(CheckCircleBase, 'CheckCircle')
export const ChevronDown = duotone(ChevronDownBase, 'ChevronDown')
export const ChevronRight = duotone(ChevronRightBase, 'ChevronRight')
export const CircleAlert = duotone(CircleAlertBase, 'CircleAlert')
export const Coins = duotone(CoinsBase, 'Coins')
export const CreditCard = duotone(CreditCardBase, 'CreditCard')
export const DollarSign = duotone(DollarSignBase, 'DollarSign')
export const Download = duotone(DownloadBase, 'Download')
export const Dumbbell = duotone(DumbbellBase, 'Dumbbell')
export const Eye = duotone(EyeBase, 'Eye')
export const EyeOff = duotone(EyeOffBase, 'EyeOff')
export const FileText = duotone(FileTextBase, 'FileText')
export const Flag = duotone(FlagBase, 'Flag')
export const FolderOpen = duotone(FolderOpenBase, 'FolderOpen')
export const Gamepad2 = duotone(Gamepad2Base, 'Gamepad2')
export const Gift = duotone(GiftBase, 'Gift')
export const GraduationCap = duotone(GraduationCapBase, 'GraduationCap')
export const GripVertical = duotone(GripVerticalBase, 'GripVertical')
export const HeartPulse = duotone(HeartPulseBase, 'HeartPulse')
export const Home = duotone(HomeBase, 'Home')
export const Info = duotone(InfoBase, 'Info')
export const KeyRound = duotone(KeyRoundBase, 'KeyRound')
export const Laptop = duotone(LaptopBase, 'Laptop')
export const LayoutDashboard = duotone(LayoutDashboardBase, 'LayoutDashboard')
export const LayoutGrid = duotone(LayoutGridBase, 'LayoutGrid')
export const LoaderCircle = duotone(LoaderCircleBase, 'LoaderCircle')
export const LockKeyhole = duotone(LockKeyholeBase, 'LockKeyhole')
export const LogOut = duotone(LogOutBase, 'LogOut')
export const Mail = duotone(MailBase, 'Mail')
export const MailCheck = duotone(MailCheckBase, 'MailCheck')
export const Menu = duotone(MenuBase, 'Menu')
export const Minus = duotone(MinusBase, 'Minus')
export const Moon = duotone(MoonBase, 'Moon')
export const PawPrint = duotone(PawPrintBase, 'PawPrint')
export const Pencil = duotone(PencilBase, 'Pencil')
export const Phone = duotone(PhoneBase, 'Phone')
export const PieChart = duotone(PieChartBase, 'PieChart')
export const PiggyBank = duotone(PiggyBankBase, 'PiggyBank')
export const Pipette = duotone(PipetteBase, 'Pipette')
export const Plane = duotone(PlaneBase, 'Plane')
export const Plus = duotone(PlusBase, 'Plus')
export const Receipt = duotone(ReceiptBase, 'Receipt')
export const Repeat = duotone(RepeatBase, 'Repeat')
export const RotateCcw = duotone(RotateCcwBase, 'RotateCcw')
export const Search = duotone(SearchBase, 'Search')
export const Send = duotone(SendBase, 'Send')
export const Settings = duotone(SettingsBase, 'Settings')
export const Shield = duotone(ShieldBase, 'Shield')
export const ShieldCheck = duotone(ShieldCheckBase, 'ShieldCheck')
export const ShieldOff = duotone(ShieldOffBase, 'ShieldOff')
export const Shirt = duotone(ShirtBase, 'Shirt')
export const ShoppingCart = duotone(ShoppingCartBase, 'ShoppingCart')
export const SlidersHorizontal = duotone(SlidersHorizontalBase, 'SlidersHorizontal')
export const Sparkles = duotone(SparklesBase, 'Sparkles')
export const Sun = duotone(SunBase, 'Sun')
export const Tag = duotone(TagBase, 'Tag')
export const Tags = duotone(TagsBase, 'Tags')
export const Target = duotone(TargetBase, 'Target')
export const Trash2 = duotone(Trash2Base, 'Trash2')
export const TrendingDown = duotone(TrendingDownBase, 'TrendingDown')
export const TrendingUp = duotone(TrendingUpBase, 'TrendingUp')
export const Upload = duotone(UploadBase, 'Upload')
export const Users = duotone(UsersBase, 'Users')
export const Utensils = duotone(UtensilsBase, 'Utensils')
export const Wallet = duotone(WalletBase, 'Wallet')
export const X = duotone(XBase, 'X')
export const ArrowUpRight = duotone(ArrowUpRightBase, 'ArrowUpRight')
export const ArrowDownRight = duotone(ArrowDownRightBase, 'ArrowDownRight')
export const ChartLineUp = duotone(ChartLineUpBase, 'ChartLineUp')
export const MoreHorizontal = duotone(MoreHorizontalBase, 'MoreHorizontal')
export const ChevronsUpDown = duotone(ChevronsUpDownBase, 'ChevronsUpDown')
export const ArrowRight = duotone(ArrowRightBase, 'ArrowRight')
export const Github = duotone(GithubBase, 'Github')
export const Smartphone = duotone(SmartphoneBase, 'Smartphone')
export const Zap = duotone(ZapBase, 'Zap')
