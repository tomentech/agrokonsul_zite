import appConfigJson from '../data/json/appConfig.json';

export type Language = 'id' | 'en';

export type UserRole = 'admin' | 'manager' | 'owner';

export type MenuKey =
  | 'dashboard'
  | 'mitra_client'
  | 'mitra_supplier'
  | 'mitra_affiliate'
  | 'layanan'
  | 'progress'
  | 'office'
  | 'finance'
  | 'laporan'
  | 'database'
  | 'pengaturan_akun'
  | 'pengaturan_bisnis'
  | 'pengaturan_sistem'
  | 'pengaturan_akses';

export type WebsitePageKey =
  | 'beranda'
  | 'pendampingan'
  | 'pemulihan'
  | 'produk'
  | 'artikel'
  | 'tentang_kami';

export interface WebsitePageConfig {
  key: WebsitePageKey;
  path: string;
  labelId: string;
  labelEn: string;
}

export interface SystemSettings {
  idPerusahaan: string;
  namaPerusahaan: string;
  logoPerusahaan: string;
  whatsapp: string;
  email: string;
  alamat: string;
  bahasa: Language;
  websitePages: WebsitePageConfig[];
}

export type AddressLabelType = 'Rumah' | 'Kantor' | 'Gudang' | 'Basecamp';

export interface UserAddressItem {
  id: string;
  labelAlamat: AddressLabelType;
  alamat: string;
  kecamatan: string;
  kabupatenKota: string;
  provinsi: string;
  kodePos: string;
  titikGoogleMap: string;
}

export interface UserAccount {
  id: string;
  fotoProfil: string;
  nama: string;
  whatsapp: string;
  email: string;
  username: string;
  password: string;
  pin: string;
  role: UserRole;
  izinMenu: MenuKey[];
  statusAktif: boolean;
  daftarAlamat?: UserAddressItem[];
}

export type ClientKategori = 'Mandiri' | 'Organisasi' | 'Instansi';

export const CLIENT_ENTITAS_OPTIONS: Record<ClientKategori, string[]> =
  appConfigJson.clientEntitasOptions as Record<ClientKategori, string[]>;

export interface ClientItem {
  clientId: string;
  fotoProfil?: string;
  kategori?: ClientKategori;
  entitas?: string;
  namaClient: string;
  noWa: string;
  email?: string;
  alamat?: string;
  kecamatan?: string;
  kabupatenKota?: string;
  provinsi?: string;
  kodePos?: string;
  username?: string;
  lokasiLahan: string;
  jenisKomoditas: string;
  statusAkun: 'Aktif' | 'Nonaktif';
  passwordPin: string;
  tanggalDaftar: string; // YYYY-MM-DD in GMT+7
  daftarAlamat?: UserAddressItem[];
}

export interface SupplierItem {
  supplierId: string;
  namaSupplier: string;
  alamatCabang: string;
  namaAgen: string;
  noWa: string;
  isAffiliate: boolean;
  kodeAffiliate: string;
  komisiPersen: number;
  statusMitra: 'Aktif' | 'Nonaktif';
}

export interface MaterialProductItem {
  id: string; // Format 0101-001-0001
  urutanKategori: string; // ##
  urutanBrand: string; // ##
  urutanMaterial: string; // ###
  urutanTipe: string; // ####
  tanggalUpdate: string; // YYYY-MM-DD GMT+7
  kategori: string;
  brand: string;
  material: string;
  tipe: string;
  komposisiNutrisi: string;
  formulaAplikasi: string;
  hargaSatuan: number;
  stok: number;
  lokasiRuang: string;
  lokasiRak: string;
  previewGambar: string;
}

export type ServiceType = 'Pendampingan' | 'Pemulihan';
export type ApprovalStatus = 'Entry' | 'Approved';
export type PaymentStatus = 'DP' | 'Lunas';

export interface ServiceItem {
  layananId: string;
  jenisLayanan: ServiceType;
  clientId: string;
  supplierId: string;
  namaPaket: string;
  rencanaTindakan: string;
  statusApproval: ApprovalStatus;
  statusPembayaran: PaymentStatus;
  totalBiaya: number;
  nominalDp: number;
  sisaPiutang: number;
  tanggalDibuat: string; // YYYY-MM-DD GMT+7
  labelLahan?: string;
  kendala?: string;
  komoditas?: string;
  varietas?: string;
  totalBenihKg?: number;
  pengalamanTanam?: string;
  lokasiLahanLink?: string;
  ketinggianMdpl?: number;
  tanggalTanam?: string; // YYYY-MM-DD GMT+7
  estimasiPanen?: string; // YYYY-MM-DD GMT+7
  mulaiLayanan?: string; // YYYY-MM-DD GMT+7
  akhirLayanan?: string; // YYYY-MM-DD GMT+7
}

export interface ProgressLogItem {
  progressId: string;
  jenisLayanan: ServiceType;
  layananId: string;
  clientId: string;
  tanggal: string; // YYYY-MM-DD GMT+7
  tahapAtauKondisi: string;
  halYangHarusDilakukan: string;
  persentase: number;
  catatan: string;
  nutrisi?: string;
  dosisKg?: number;
  dokumentasi?: string;
}

export type DocumentType = 'Invoice' | 'Kwitansi' | 'Laporan Progress';

export interface OfficeDocumentItem {
  dokumenId: string;
  tipeDokumen: DocumentType;
  layananId: string;
  clientId: string;
  tanggalTerbit: string; // YYYY-MM-DD GMT+7
  nominal: number;
  statusBayar: PaymentStatus;
  linkTemplate: string;
  catatan?: string;
}

export interface TransactionInItem {
  masukId: string;
  tanggal: string; // YYYY-MM-DD GMT+7
  sumberDana: string;
  clientId: string;
  layananId: string;
  metodeBayar: string;
  nominalMasuk: number;
  keterangan: string;
}

export interface TransactionOutItem {
  keluarId: string;
  tanggal: string; // YYYY-MM-DD GMT+7
  kategoriBiaya: string;
  supplierId: string;
  metodeBayar: string;
  nominalKeluar: number;
  keterangan: string;
}

export interface BalanceAdjustments {
  asetTetap: number;
  kewajiban: number;
  modalAwal: number;
}

export type TemplateCategory = 'Analisis' | 'Template Dokumen' | 'Pesan WhatsApp';

export interface TemplateReportItem {
  templateId: string;
  menuTerkait: string;
  tipeItem: TemplateCategory;
  judulTemplate: string;
  isiTemplateTeks: string;
  variabelPlaceholder: string;
}

export interface SpreadsheetConfigItem {
  id: string;
  kode: string;
  namaFile: string;
  domain: string;
  spreadsheetId: string;
  gasWebAppUrl: string;
  statusKoneksi: 'Terhubung' | 'Lokal' | 'Gagal';
  lastSync?: string;
}

export interface TeraboxFolderItem {
  id: string;
  namaFolder: string;
  kategori: string;
  linkFolder: string;
  keterangan: string;
}

export type PortalRoute =
  | 'website'
  | 'client_signup'
  | 'client_dashboard'
  | 'admin_backoffice';

export interface ClientCartItem {
  materialId: string;
  qty: number;
}

export interface AppDatabaseState {
  systemSettings: SystemSettings;
  users: UserAccount[];
  clients: ClientItem[];
  suppliers: SupplierItem[];
  materials: MaterialProductItem[];
  services: ServiceItem[];
  progressLogs: ProgressLogItem[];
  officeDocs: OfficeDocumentItem[];
  transactionsIn: TransactionInItem[];
  transactionsOut: TransactionOutItem[];
  balanceAdjustments: BalanceAdjustments;
  templates: TemplateReportItem[];
  spreadsheets: SpreadsheetConfigItem[];
  teraboxFolders: TeraboxFolderItem[];
  completedClientTasks?: string[];
  clientCart?: Record<string, ClientCartItem[]>;
}
