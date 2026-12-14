import appConfigJson from './json/appConfig.json';
import seedDatabaseJson from './json/seedDatabase.json';
import {
  AddressLabelType,
  AppDatabaseState,
  ClientKategori,
  MenuKey,
  WebsitePageConfig,
} from '../types/agro';

export const DEFAULT_WEBSITE_PAGES: WebsitePageConfig[] =
  appConfigJson.defaultWebsitePages as WebsitePageConfig[];

export const ALL_ADMIN_MENUS: MenuKey[] = appConfigJson.allAdminMenus as MenuKey[];

export const ALL_MANAGER_OWNER_MENUS: MenuKey[] =
  appConfigJson.allManagerOwnerMenus as MenuKey[];

export const CLIENT_TAB_PATHS = appConfigJson.clientTabPaths as Record<
  'all' | 'tasks' | 'cart' | 'billing' | 'settings',
  string
>;

export const ADMIN_MENU_PATHS = appConfigJson.adminMenuPaths as Record<MenuKey, string>;

export const CLIENT_KATEGORI_LIST: ClientKategori[] =
  appConfigJson.clientKategoriList as ClientKategori[];

export const ADDRESS_LABEL_LIST: AddressLabelType[] =
  appConfigJson.addressLabels as AddressLabelType[];

export const APP_STORAGE_KEYS = appConfigJson.storageKeys;

export const DEFAULT_AVATARS = appConfigJson.defaultAvatars;

export const SEED_DATABASE_STATE: AppDatabaseState =
  seedDatabaseJson as AppDatabaseState;
