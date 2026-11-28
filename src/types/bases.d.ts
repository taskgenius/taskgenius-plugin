import { App, Editor, Menu, TAbstractFile, TFolder } from "obsidian";

/**
 * Sort direction enum
 */
type SortDirection = "ASC" | "DESC" | "TOGGLE" | "NONE";

/**
 * Property type enum
 */
type PropertyType = "note" | "file" | "formula";

/**
 * Data type enum for properties
 */
type PropertyDataType =
	| "text"
	| "number"
	| "date"
	| "boolean"
	| "list"
	| "object";

interface BasesLocalization {
	/**
	 * Returns the plugin name
	 */
	name(): string;

	/**
	 * Returns the plugin description
	 */
	desc(): string;

	/**
	 * Returns the command text for creating a new base file
	 */
	commandCreateNew(): string;

	/**
	 * Returns the command text for inserting a new base
	 */
	commandInsertNew(): string;

	/**
	 * Returns the command text for copying table
	 */
	commandCopyTable(): string;

	/**
	 * Returns the command text for changing view
	 */
	commandChangeView(): string;

	/**
	 * Returns the action text for creating a new base
	 */
	actionNewBase(): string;

	/**
	 * Returns error message for view registration failure
	 * @param options - Contains viewID that failed to register
	 */
	msgErrorRegisterView(options: { viewID: string }): string;

	/**
	 * Table view localization
	 */
	table: {
		name(): string;
	};

	/**
	 * Cards view localization
	 */
	cards: {
		name(): string;
	};
}

/**
 * Extended plugin interface that includes bases
 */
interface BasePlugins {
	bases: BasesLocalization;
	// Other plugins can be added here as discovered
	commandPalette?: {
		instructionNavigate(): string;
		instructionUse(): string;
		instructionDismiss(): string;
	};
	editorStatus?: {
		name(): string;
		desc(): string;
		read(): string;
		editSource(): string;
		editLivePreview(): string;
	};
}

/**
 * Global BasePlugin interface
 */
interface BasePlugin {
	plugins: BasePlugins;
	setting?: {
		appearance?: {
			labelCurrentlyActive(): string;
		};
	};
}

// View related types
interface BasesViewSettings {
	get(key: string): unknown;
	set(data: unknown): void;
	getOrder(): string[] | null;
	setOrder(order: string[]): void;
	getDisplayName(prop: unknown): string;
	setDisplayName(prop: unknown, name: string): void;
	getViewName(): string;
}

interface BasesViewData {
	entries: BasesEntry[];
}

interface BasesEntry {
	/** Context object with app instance and filter */
	ctx: {
		_local: unknown;
		app: App;
		filter: unknown;
		formulas: unknown;
		localUsed: boolean;
	};
	/** File object */
	file: {
		parent: TFolder | null;
		deleted: boolean;
		vault: unknown;
		path: string;
		name: string;
		extension: string;
		getShortName(): string;
	};
	/** Formula definitions */
	formulas: Record<string, unknown>;
	/** Implicit file properties */
	implicit: {
		file: unknown;
		name: string;
		path: string;
		folder: string;
		ext: string;
	};
	/** Lazy evaluation cache for computed values */
	lazyEvalCache: Record<string, unknown>;
	/** File properties from frontmatter */
	properties: Record<string, unknown>;

	/** Get value for a property */
	getValue(prop: { type: "note" | "file" | "formula"; name: string }): unknown;
	/** Update a property value */
	updateProperty(key: string, value: unknown): void;
	/** Get formula value */
	getFormulaValue(formula: string): unknown;
	/** Get all property keys */
	getPropertyKeys(): string[];
}

interface BasesProperty {
	name: string;
	type: PropertyType;
	dataType?: PropertyDataType;
}

/**
 * Base view interface that all view types inherit from
 */
interface BaseView {
	/**
	 * Called when the view is loaded
	 */
	onload?(): void;

	/**
	 * Called when the view is unloaded
	 */
	onunload?(): void;

	/**
	 * Returns the actions menu items for this view
	 */
	onActionsMenu(): Array<{
		name: string;
		callback: () => void;
		icon: string;
	}>;

	/**
	 * Returns the edit menu items for this view
	 */
	onEditMenu(): Array<{
		displayName: string;
		component: (container: HTMLElement) => unknown;
	}>;

	/**
	 * Called when the view is resized
	 */
	onResize(): void;
}

/**
 * Generic view type that can be extended for different view implementations
 */
interface BasesView extends BaseView {
	type: string;
	app: App;
	containerEl: HTMLElement;
	settings: BasesViewSettings;
	// New Bases API may provide a model object instead of array groups
	data: unknown;
	// New Bases API also exposes allProperties; keep backward compatibility
	allProperties?: BasesProperty[];
	properties?: BasesProperty[];
	// View config from Bases
	config?: unknown;

	// Core methods
	updateConfig(settings: BasesViewSettings): void;
	updateData(properties: BasesProperty[], data: unknown): void;
	display(): void;
	// Ephemeral state (new Bases API)
	getEphemeralState?(): unknown;
	setEphemeralState?(state: unknown): void;
}

// Function related types
interface BasesFunction {
	name: string;
	returnType?: string;
	args?: Array<{
		name: string;
		type: string | string[];
		optional?: boolean;
	}>;
	isOperator?: boolean;

	apply(arg1: unknown, arg2?: unknown): unknown;
	getDisplayName?(type: string): string;
	getRHSWidgetType?(type: string): string;
	serialize?(arg1: string, arg2?: string): string;
}

interface BasesOperatorFunction extends BasesFunction {
	isOperator: true;
}

// View factory function type
type BasesViewFactory = (container: HTMLElement) => BaseView;

/**
 * View registration configuration
 */
interface BasesViewRegistration {
	name: string;
	icon: string;
	factory: BasesViewFactory;
	getSettings?: () => unknown;
}

/**
 * Operator function configuration
 */
interface OperatorFuncConfig {
	funcName: string;
	display: string;
	inverseDisplay: string;
}

// Plugin interface extension
interface BasesPlugin {
	id: string;
	name: string;
	description: string;
	defaultOn: boolean;
	app: App;
	handlers: Record<string, BasesViewFactory>;
	functions: Record<string, BasesFunction>;
	registrations: Record<string, BasesViewRegistration>;

	// Methods
	init(app: App, plugin: unknown): void;
	onEnable(app: App, plugin: unknown): void;
	registerView(viewId: string, factory: BasesViewFactory): void;
	registerView(viewId: string, config: BasesViewRegistration): void;
	deregisterView(viewId: string): void;
	getViewTypes(): string[];
	getViewFactory(viewId: string): BasesViewFactory | null;
	getRegistration(viewId: string): BasesViewRegistration | null;
	getRegistrations(): Record<string, BasesViewRegistration>;
	registerFunction(func: BasesFunction): void;
	deregisterFunction(name: string): void;
	getFunction(name: string): BasesFunction | null;
	getOperatorFunctions(): BasesOperatorFunction[];
	createAndEmbedBase(editor: Editor): Promise<void>;
	createNewBasesFile(
		parent: TFolder,
		name?: string,
		template?: string
	): Promise<unknown>;
	onFileMenu(menu: Menu, file: TAbstractFile, source: string, trigger?: unknown): void;
}

// Declare global variable
declare const BasePlugin: BasePlugin;
