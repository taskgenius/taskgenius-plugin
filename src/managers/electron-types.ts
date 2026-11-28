/**
 * Minimal local typings for the subset of the Electron API used by the
 * desktop integration (tray, notifications, quick capture window).
 * Electron is not a dependency of this plugin; it is resolved at runtime
 * from `window.electron` or `window.require("electron")`, and any member
 * may be missing depending on the Obsidian/Electron version.
 */

export interface ElectronNativeImage {
	setTemplateImage?: (option: boolean) => void;
}

export interface ElectronNativeImageStatic {
	createEmpty(): ElectronNativeImage;
	createFromDataURL(dataURL: string): ElectronNativeImage;
}

/** Opaque Electron Menu instance */
export type ElectronMenu = object;

export interface ElectronMenuItemTemplate {
	label?: string;
	type?: "separator";
	enabled?: boolean;
	accelerator?: string;
	click?: () => unknown;
	submenu?: ElectronMenuItemTemplate[];
}

export interface ElectronMenuStatic {
	buildFromTemplate(template: ElectronMenuItemTemplate[]): ElectronMenu;
}

export interface ElectronTray {
	setContextMenu(menu: ElectronMenu): void;
	setToolTip(toolTip: string): void;
	setTitle?: (title: string) => void;
	setImage?: (image: ElectronNativeImage) => void;
	on?: (event: string, listener: () => unknown) => void;
	removeAllListeners?: () => void;
	destroy?: () => void;
	isDestroyed?: () => boolean;
}

export type ElectronTrayConstructor = new (
	image: ElectronNativeImage,
) => ElectronTray;

export interface ElectronNativeTheme {
	shouldUseDarkColors?: boolean;
	on?: (event: string, listener: () => void) => void;
	off?: (event: string, listener: () => void) => void;
	removeListener?: (event: string, listener: () => void) => void;
}

export interface ElectronWebContents {
	executeJavaScript(code: string): Promise<unknown>;
	once(event: string, listener: () => unknown): void;
	on(
		event: "ipc-message",
		listener: (event: unknown, channel: string, ...args: unknown[]) => unknown,
	): void;
}

export interface ElectronBrowserWindow {
	webContents: ElectronWebContents;
	isDestroyed(): boolean;
	show(): void;
	showInactive?: () => void;
	focus(): void;
	close(): void;
	loadURL(url: string): Promise<void>;
	setContentSize(width: number, height: number, animate?: boolean): void;
	once(event: string, listener: () => unknown): void;
	on(event: string, listener: () => unknown): void;
	isMinimized?: () => boolean;
	restore?: () => void;
	setAlwaysOnTop?: (flag: boolean) => void;
}

export interface ElectronBrowserWindowStatic {
	new (options: Record<string, unknown>): ElectronBrowserWindow;
	fromWebContents?: (
		webContents: ElectronWebContents,
	) => ElectronBrowserWindow | null;
}

export interface ElectronIpcMainEvent {
	reply(channel: string, ...args: unknown[]): void;
}

export interface ElectronIpcMain {
	handle(
		channel: string,
		listener: (event: ElectronIpcMainEvent, ...args: unknown[]) => unknown,
	): void;
	removeHandler(channel: string): void;
	on(
		channel: string,
		listener: (event: ElectronIpcMainEvent, ...args: unknown[]) => unknown,
	): void;
	removeAllListeners(channel: string): void;
}

export interface ElectronNotification {
	show?: () => void;
	close?: () => void;
	onclick?: (() => void) | null;
}

export type ElectronNotificationConstructor = new (options: {
	title: string;
	body: string;
}) => ElectronNotification;

/** APIs available both on the electron module and on `electron.remote` */
interface ElectronSharedApis {
	Tray?: ElectronTrayConstructor;
	nativeImage?: ElectronNativeImageStatic;
	nativeTheme?: ElectronNativeTheme;
	Menu?: ElectronMenuStatic;
	BrowserWindow?: ElectronBrowserWindowStatic;
	ipcMain?: ElectronIpcMain;
}

export interface ElectronRemote extends ElectronSharedApis {
	getCurrentWindow?: () => ElectronBrowserWindow | null;
	getCurrentWebContents?: () => ElectronWebContents | null;
}

export interface ElectronModule extends ElectronSharedApis {
	remote?: ElectronRemote;
	ipcRenderer?: unknown;
	webContents?: {
		getFocusedWebContents?: () => ElectronWebContents | null;
	};
	Notification?: ElectronNotificationConstructor;
}

/** Globals through which Electron may be reachable in the renderer */
export interface ElectronHost {
	electron?: ElectronModule;
	require?: (id: string) => unknown;
}
