import { t } from "../translations/helper";
import type TaskProgressBarPlugin from "../index"; // Type-only import
import { BaseHabitData } from "../types/habit-card";
import type { RootFilterState } from "../components/features/task/filter/ViewTaskFilter";
import type { IcsManagerConfig } from "../types/ics";
import type { EnhancedTimeParsingConfig } from "../types/time-parsing";
import type { FileSourceConfiguration } from "../types/file-source";
import { WorkspacesConfig } from "@/types/workspace";

// Interface for individual project review settings (If still needed, otherwise remove)
// Keep it for now, in case it's used elsewhere, but it's not part of TaskProgressBarSettings anymore
export interface ProjectReviewSetting {
	frequency: string; // Days between reviews
	lastReviewed?: number;
	reviewedTaskIds?: string[];
}

// Interface for individual view settings (If still needed, otherwise remove)
// Keep it for now, in case it's used elsewhere, but it's not part of TaskProgressBarSettings anymore
export interface TaskViewSetting {
	hideCompletedAndAbandonedTasks: boolean;
	sortCriteria: string[];
}

// Define and export ViewMode type
export type ViewMode =
	| "inbox"
	| "forecast"
	| "projects"
	| "tags"
	| "review"
	| "flagged" // Added flagged as it was in the default config attempt
	| (string & {}); // Allow custom view IDs (`& {}` keeps literal autocompletion)

export type DateExistType = "hasDate" | "noDate" | "any";
export type PropertyExistType = "hasProperty" | "noProperty" | "any";

// Define and export ViewFilterRule interface
export interface ViewFilterRule {
	// Simple example, expand as needed
	tagsInclude?: string[];
	tagsExclude?: string[];
	statusInclude?: string[];
	statusExclude?: string[];
	project?: string;
	priority?: string;
	hasDueDate?: DateExistType;
	dueDate?: string; // e.g., 'today', 'next-week', 'yyyy-mm-dd'
	hasStartDate?: DateExistType;
	startDate?: string;
	hasScheduledDate?: DateExistType;
	scheduledDate?: string;
	hasCreatedDate?: DateExistType;
	createdDate?: string;
	hasCompletedDate?: DateExistType;
	completedDate?: string;
	hasRecurrence?: PropertyExistType;
	recurrence?: string;
	textContains?: string;
	pathIncludes?: string;
	pathExcludes?: string;
	// Add more rules based on Task properties: createdDate, completedDate, recurrence, context, time estimates etc.

	// Add advanced filtering support
	advancedFilter?: RootFilterState;
}

// Define and export ViewConfig interface
export interface ViewConfig {
	id: ViewMode;
	name: string;
	icon: string;
	type: "default" | "custom";
	visible: boolean; // Show in sidebar
	hideCompletedAndAbandonedTasks: boolean; // Per-view setting
	filterBlanks: boolean; // Per-view setting
	filterRules?: ViewFilterRule; // ADDED: Optional filter rules for ALL views
	sortCriteria?: SortCriterion[]; // ADDED: Optional sort criteria for ALL views
	specificConfig?: SpecificViewConfig; // ADDED: Optional property for view-specific settings
	region?: "top" | "bottom"; // 视图区域：顶部或底部，用于侧边栏分组
}

// ADDED: Specific config interfaces
export interface KanbanSpecificConfig {
	viewType: "kanban"; // Discriminator
	showCheckbox: boolean;
	hideEmptyColumns: boolean;
	defaultSortField:
		| "priority"
		| "dueDate"
		| "scheduledDate"
		| "startDate"
		| "createdDate";
	defaultSortOrder: "asc" | "desc";
	// New properties for flexible column grouping
	groupBy:
		| "status"
		| "priority"
		| "tags"
		| "project"
		| "dueDate"
		| "scheduledDate"
		| "startDate"
		| "context"
		| "filePath";
	customColumns?: KanbanColumnConfig[]; // Custom column definitions when not using status
	hiddenColumns?: string[]; // List of hidden column titles
}

export interface KanbanColumnConfig {
	id: string;
	title: string;
	value: string | number | null; // The value that tasks should have for this property to appear in this column
	color?: string; // Optional color for the column
	order: number; // Display order
}

export interface CalendarSpecificConfig {
	viewType: "calendar"; // Discriminator
	firstDayOfWeek?: number; // 0=Sun, 1=Mon, ..., 6=Sat; undefined=locale default
	hideWeekends?: boolean; // Whether to hide weekend columns/cells in calendar views

	// Working hours configuration (v0.6.0+)
	showWorkingHoursOnly?: boolean; // Only show working hours in week/day views
	workingHoursStart?: number; // Start hour (0-23), default: 9
	workingHoursEnd?: number; // End hour (0-23), default: 18
}

/**
 * Day filter configuration for custom calendar views
 * Supports preset filters and custom day selection
 */
export interface DayFilterConfig {
	/** Filter type: none, preset, or custom */
	type: "none" | "hideWeekends" | "hideWeekdays" | "customDays";
	/** Custom hidden days (0=Sunday, 1=Monday, ..., 6=Saturday) */
	hiddenDays?: number[];
}

/**
 * Time filter configuration for week/day views
 * Controls which time slots are displayed
 */
export interface TimeFilterConfig {
	/** Whether time filtering is enabled */
	enabled: boolean;
	/** Filter type: working hours preset or custom range */
	type: "workingHours" | "custom";
	/** Start hour (0-23), default: 9 */
	startHour: number;
	/** End hour (0-23), default: 18 */
	endHour: number;
}

/**
 * Custom calendar view configuration
 * Allows users to create customized calendar views based on Month/Week/Day
 */
export interface CustomCalendarViewConfig {
	/** Unique identifier for this custom view */
	id: string;
	/** Display name shown in UI */
	name: string;
	/** Icon identifier (Lucide icon name) */
	icon: string;
	/** Base view type to inherit from */
	baseViewType: "month" | "week" | "day" | "agenda" | "year";
	/** Whether this view is enabled and visible */
	enabled: boolean;
	/** Display order in the view switcher */
	order: number;

	/** Calendar-specific configuration */
	calendarConfig: CustomCalendarConfig;

	/** Creation timestamp */
	createdAt: number;
	/** Last update timestamp */
	updatedAt: number;
}

/**
 * Calendar configuration options for custom views
 * Maps to @taskgenius/calendar CalendarConfig options
 */
export interface CustomCalendarConfig {
	// Basic configuration
	/** First day of week: 0=Sunday, 1=Monday, ..., 6=Saturday */
	firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
	/** Show week numbers in month view */
	showWeekNumbers?: boolean;
	/** Show event count badges on date cells */
	showEventCounts?: boolean;
	/** Maximum events to show per row before "+N more" indicator (month view) */
	maxEventsPerRow?: number;

	/** Day filter configuration */
	dayFilter?: DayFilterConfig;

	/** Time filter configuration (week/day views only) */
	timeFilter?: TimeFilterConfig;

	/** Custom date format configuration */
	dateFormats?: {
		/** Month header format (e.g., "yyyy M") */
		monthHeader?: string;
		/** Day header format (e.g., "yyyy M d") */
		dayHeader?: string;
	};
}

export interface GanttSpecificConfig {
	viewType: "gantt"; // Discriminator
	showTaskLabels: boolean;
	useMarkdownRenderer: boolean;
}

export interface ForecastSpecificConfig {
	viewType: "forecast"; // Discriminator
	firstDayOfWeek?: number; // 0=Sun, 1=Mon, ..., 6=Sat; undefined=locale default
	hideWeekends?: boolean; // Whether to hide weekend columns/cells in forecast calendar
	showCompletedOnCompletionDate?: boolean; // Place completed tasks on their completion date instead of scheduled/due date
}

export interface TwoColumnSpecificConfig {
	viewType: "twocolumn"; // Discriminator
	taskPropertyKey: string; // Task property to use as the left column grouping (e.g., "tags", "project", "priority", "context")
	leftColumnTitle: string; // Title for the left column
	rightColumnDefaultTitle: string; // Default title for the right column
	multiSelectText: string; // Text to show when multiple items are selected
	emptyStateText: string; // Text to show when no items are selected
}

export interface TableSpecificConfig {
	viewType: "table"; // Discriminator
	enableTreeView: boolean; // Enable hierarchical tree view
	enableLazyLoading: boolean; // Enable lazy loading for large datasets
	pageSize: number; // Number of rows to load per batch
	enableInlineEditing: boolean; // Enable inline editing of task properties
	visibleColumns: string[]; // Array of column IDs to display
	columnWidths: Record<string, number>; // Column width settings
	sortableColumns: boolean; // Enable column sorting
	resizableColumns: boolean; // Enable column resizing
	showRowNumbers: boolean; // Show row numbers
	enableRowSelection: boolean; // Enable row selection
	enableMultiSelect: boolean; // Enable multiple row selection
	defaultSortField: string; // Default sort field
	defaultSortOrder: "asc" | "desc"; // Default sort order
}

export interface QuadrantSpecificConfig {
	viewType: "quadrant"; // Discriminator
	hideEmptyQuadrants: boolean; // Hide quadrants with no tasks
	autoUpdatePriority: boolean; // Automatically update task priority when moved between quadrants
	autoUpdateTags: boolean; // Automatically add/remove urgent/important tags when moved
	showTaskCount: boolean; // Show task count in each quadrant header
	defaultSortField:
		| "priority"
		| "dueDate"
		| "scheduledDate"
		| "startDate"
		| "createdDate";
	defaultSortOrder: "asc" | "desc";
	urgentTag: string; // Tag to identify urgent tasks (default: "#urgent")
	importantTag: string; // Tag to identify important tasks (default: "#important")
	urgentThresholdDays: number; // Days until due date to consider task urgent
	usePriorityForClassification: boolean; // Use priority levels instead of tags for classification
	urgentPriorityThreshold: number; // Priority level (1-5) to consider task urgent when using priority
	importantPriorityThreshold: number; // Priority level (1-5) to consider task important when using priority
	customQuadrantColors: boolean; // Use custom colors for quadrants
	quadrantColors: {
		urgentImportant: string; // Red - Crisis
		notUrgentImportant: string; // Green - Goals
		urgentNotImportant: string; // Yellow - Interruptions
		notUrgentNotImportant: string; // Gray - Time wasters
	};
}

export interface QuadrantColumnConfig {
	id: string;
	title: string;
	description: string;
	priorityEmoji: string;
	urgentTag?: string;
	importantTag?: string;
	color: string;
	order: number;
}

// ADDED: Union type for specific configs
export type SpecificViewConfig =
	| KanbanSpecificConfig
	| CalendarSpecificConfig
	| GanttSpecificConfig
	| TwoColumnSpecificConfig
	| ForecastSpecificConfig
	| TableSpecificConfig
	| QuadrantSpecificConfig;

/** Define the structure for task statuses */
export interface TaskStatusConfig extends Record<string, string> {
	completed: string;
	inProgress: string;
	abandoned: string;
	planned: string;
	notStarted: string;
}

/** Define the structure for task filter presets */
export interface PresetTaskFilter {
	id: string;
	name: string;
	options: {
		// TaskFilterOptions structure is embedded here
		includeCompleted: boolean;
		includeInProgress: boolean;
		includeAbandoned: boolean;
		includeNotStarted: boolean;
		includePlanned: boolean;
		includeParentTasks: boolean;
		includeChildTasks: boolean;
		includeSiblingTasks: boolean;
		advancedFilterQuery: string;
		filterMode: "INCLUDE" | "EXCLUDE";
	};
}

/** Define the structure for task filter settings */
export interface TaskFilterSettings {
	enableTaskFilter: boolean;
	presetTaskFilters: PresetTaskFilter[];
}

/** Define the structure for task status cycle settings */
export interface TaskStatusCycle {
	[key: string]: string;
}

/** Define the structure for a single status cycle */
export interface StatusCycle {
	/** Unique identifier for this cycle */
	id: string;
	/** Display name for this cycle */
	name: string;
	/** Optional description */
	description?: string;
	/** Priority level (lower number = higher priority, 0 is highest) */
	priority: number;
	/** Ordered list of status names in this cycle */
	cycle: string[];
	/** Mapping from status name to checkbox mark character */
	marks: Record<string, string>;
	/** Whether this cycle is currently enabled */
	enabled: boolean;
	/** Optional color for UI visualization */
	color?: string;
	/** Optional icon for UI visualization */
	icon?: string;
}

/** Define the structure for completed task mover settings */
export interface CompletedTaskMoverSettings {
	enableCompletedTaskMover: boolean;
	taskMarkerType: "version" | "date" | "custom";
	versionMarker: string;
	dateMarker: string;
	customMarker: string;
	treatAbandonedAsCompleted: boolean;
	completeAllMovedTasks: boolean;
	withCurrentFileLink: boolean;
	// Default file and location settings for auto-move
	enableAutoMove: boolean;
	defaultTargetFile: string;
	defaultInsertionMode: "beginning" | "end" | "after-heading";
	defaultHeadingName: string; // Used when defaultInsertionMode is "after-heading"
	// Settings for incomplete task mover
	enableIncompletedTaskMover: boolean;
	incompletedTaskMarkerType: "version" | "date" | "custom";
	incompletedVersionMarker: string;
	incompletedDateMarker: string;
	incompletedCustomMarker: string;
	withCurrentFileLinkForIncompleted: boolean;
	// Default settings for incomplete task auto-move
	enableIncompletedAutoMove: boolean;
	incompletedDefaultTargetFile: string;
	incompletedDefaultInsertionMode: "beginning" | "end" | "after-heading";
	incompletedDefaultHeadingName: string;
}

export interface QuickCaptureTemplateDefinition {
	name: string;
	template: string;
}

/** Define the structure for quick capture settings */
export interface QuickCaptureSettings {
	enableQuickCapture: boolean;
	targetFile: string;
	placeholder: string;
	appendToFile: "append" | "prepend" | "replace";
	// New settings for enhanced quick capture
	targetType: "fixed" | "daily-note" | "custom-file"; // Target type: fixed file, daily note, or custom file
	targetHeading?: string; // Optional heading to append under
	// Daily note settings
	dailyNoteSettings: {
		format: string; // Date format for daily notes (e.g., "YYYY-MM-DD")
		folder: string; // Folder path for daily notes
		template: string; // Template file path for daily notes
	};
	// Task prefix settings
	autoAddTaskPrefix?: boolean; // Whether to auto-add task prefix
	taskPrefix?: string; // The prefix to add (e.g., "- [ ]")
	defaultTags?: string; // Tags appended to every captured task line (e.g., "#todo"); empty = none
	// Minimal mode settings
	enableMinimalMode: boolean;
	minimalModeSettings: {
		suggestTrigger: string;
	};
	// New enhanced settings
	keepOpenAfterCapture?: boolean; // Keep modal open after capture
	rememberLastMode?: boolean; // Remember the last used mode
	lastUsedMode?: "checkbox" | "file"; // Last used save strategy mode
	defaultFileNameTemplate?: string; // Default template for file names
	defaultFileLocation?: string; // Default folder for new files
	fileNameTemplates?: QuickCaptureTemplateDefinition[]; // List of file name templates for quick selection
	createFileMode?: {
		defaultFolder: string; // Default folder for file creation
		useTemplate: boolean; // Whether to use a template for new files
		templateFolder?: string; // Folder containing available templates
		templateFile: string; // Template file path
		writeContentTagsToFrontmatter?: boolean; // When true, write #tags from content into frontmatter.tags (merged, deduped)
	};
	// Timer integration settings
	autoStartTimer?: boolean; // Whether to auto-start timer when creating task (default false)
}

/** Define the structure for task gutter settings */
export interface TaskGutterSettings {
	enableTaskGutter: boolean;
}

/** Define the structure for workflow stage */

// Interface for workflow definition
export interface WorkflowStage {
	id: string;
	name: string;
	type: "linear" | "cycle" | "terminal";
	next?: string | string[];
	subStages?: Array<{
		id: string;
		name: string;
		next?: string;
	}>;
	canProceedTo?: string[];
}

export interface WorkflowDefinition {
	id: string;
	name: string;
	description: string;
	stages: WorkflowStage[];
	metadata: {
		version: string;
		created: string;
		lastModified: string;
	};
}

/** Define the structure for workflow settings */
export interface WorkflowSettings {
	enableWorkflow: boolean;
	autoAddTimestamp: boolean;
	timestampFormat: string;
	removeTimestampOnTransition: boolean;
	calculateSpentTime: boolean;
	spentTimeFormat: string;
	calculateFullSpentTime: boolean;
	autoRemoveLastStageMarker: boolean;
	autoAddNextTask: boolean;
	definitions: WorkflowDefinition[]; // Uses the local WorkflowDefinition
}

export interface RewardItem {
	id: string; // Unique identifier for the reward item
	name: string; // The reward text
	occurrence: string; // Name of the occurrence level (e.g., "common", "rare")
	inventory: number; // Remaining count (-1 for unlimited)
	imageUrl?: string; // Optional image URL
	condition?: string; // Optional condition string for triggering (e.g., "#project AND #milestone")
}

export interface OccurrenceLevel {
	name: string;
	chance: number; // Probability percentage (e.g., 70 for 70%)
}

export interface RewardSettings {
	enableRewards: boolean;
	rewardItems: RewardItem[];
	occurrenceLevels: OccurrenceLevel[];
	showRewardType: "modal" | "notice"; // Type of reward display - modal (default) or notice
}

export interface HabitSettings {
	enableHabits: boolean;
	habits: BaseHabitData[]; // 存储基础习惯数据，不包含completions字段
}

/** Define the structure for auto date manager settings */
export interface AutoDateManagerSettings {
	enabled: boolean;
	manageCompletedDate: boolean;
	manageStartDate: boolean;
	manageCancelledDate: boolean;
	completedDateFormat: string;
	startDateFormat: string;
	cancelledDateFormat: string;
	completedDateMarker: string;
	startDateMarker: string;
	cancelledDateMarker: string;
}

// Define SortCriterion interface (if not already present)
export interface SortCriterion {
	field:
		| "status"
		| "completed"
		| "priority"
		| "dueDate"
		| "startDate"
		| "scheduledDate"
		| "createdDate"
		| "completedDate"
		| "content"
		| "tags"
		| "project"
		| "context"
		| "recurrence"
		| "filePath"
		| "lineNumber"; // Fields to sort by
	order: "asc" | "desc"; // Sort order
}

/** Define the structure for beta test settings */
export interface BetaTestSettings {
	enableBaseView: boolean;
}

export interface FluentViewSettings {
	enableFluent: boolean;
	workspaces?: Array<{
		id: string;
		name: string;
		color: string;
		settings?: unknown;
	}>;
	useWorkspaceSideLeaves?: boolean;
	fluentConfig?: {
		enableWorkspaces: boolean;
		defaultWorkspace?: string;
		maxOtherViewsBeforeOverflow?: number; // how many other views to show before overflow menu
	};
	interfaceStyle?: "modern" | "classic";
}

export interface ExperimentalSettings {
	// Experimental feature 1
	experimentalFeature1: boolean;
	// Experimental feature 2
	experimentalFeature2: boolean;
}

/** Project path mapping configuration */
export interface ProjectPathMapping {
	/** Path pattern (supports glob patterns) */
	pathPattern: string;
	/** Project name for this path */
	projectName: string;
	/** Whether this mapping is enabled */
	enabled: boolean;
}

/** File metadata inheritance configuration */
export interface FileMetadataInheritanceConfig {
	/** Whether file metadata inheritance is enabled */
	enabled: boolean;
	/** Whether to inherit from file frontmatter */
	inheritFromFrontmatter: boolean;
	/** Whether subtasks should inherit metadata from file frontmatter */
	inheritFromFrontmatterForSubtasks: boolean;
}

/** Project detection method configuration */
export interface ProjectDetectionMethod {
	/** Type of detection method */
	type: "metadata" | "tag" | "link";
	/** For metadata: the property key (e.g., "project")
	 *  For tag: the tag name (e.g., "project")
	 *  For link: the property key that contains links (e.g., "kind", "category") */
	propertyKey: string;
	/** For link type: optional filter for link values (e.g., only links containing "Project") */
	linkFilter?: string;
	/** Whether this method is enabled */
	enabled: boolean;
}

/** Project metadata configuration */
export interface ProjectMetadataConfig {
	/** Metadata key to use for project name (legacy, kept for backward compatibility) */
	metadataKey: string;
	/** Whether this config is enabled */
	enabled: boolean;
	/** Custom detection methods for identifying project files */
	detectionMethods?: ProjectDetectionMethod[];
}

/** Project configuration file settings */
export interface ProjectConfigFile {
	/** Name of the project configuration file */
	fileName: string;
	/** Whether to search recursively up the directory tree */
	searchRecursively: boolean;
	/** Whether this feature is enabled */
	enabled: boolean;
}

/** Metadata mapping configuration */
export interface MetadataMapping {
	/** Source metadata key */
	sourceKey: string;
	/** Target metadata key */
	targetKey: string;
	/** Whether this mapping is enabled */
	enabled: boolean;
}

/** Default project naming strategy */
export interface ProjectNamingStrategy {
	/** Naming strategy type */
	strategy: "filename" | "foldername" | "metadata";
	/** Metadata key for metadata strategy */
	metadataKey?: string;
	/** Whether to strip file extension for filename strategy */
	stripExtension?: boolean;
	/** Whether this strategy is enabled */
	enabled: boolean;
}

/** Custom project definition for fluent */
export interface CustomProject {
	id: string;
	name: string; // Internal name with dashes for metadata
	displayName?: string; // Original name with spaces for display
	color: string;
	createdAt: number;
	updatedAt: number;
}

/** Enhanced project configuration */
export interface ProjectConfiguration {
	/** Path-based project mappings */
	pathMappings: ProjectPathMapping[];
	/** Metadata-based project configuration */
	metadataConfig: ProjectMetadataConfig;
	/** Project configuration file settings */
	configFile: ProjectConfigFile;
	/** Whether to enable enhanced project features */
	enableEnhancedProject: boolean;
	/** Metadata key mappings */
	metadataMappings: MetadataMapping[];
	/** Default project naming strategy */
	defaultProjectNaming: ProjectNamingStrategy;
	/** Custom projects for fluent */
	customProjects?: CustomProject[];
}

/** File parsing configuration for extracting tasks from file metadata and tags */
export interface FileParsingConfiguration {
	/** Enable parsing tasks from file metadata */
	enableFileMetadataParsing: boolean;
	/** Metadata fields that should be treated as tasks (e.g., "dueDate", "todo", "complete") */
	metadataFieldsToParseAsTasks: string[];
	/** Enable parsing tasks from file tags */
	enableTagBasedTaskParsing: boolean;
	/** Tags that should be treated as tasks (e.g., "#todo", "#task", "#action") */
	tagsToParseAsTasks: string[];
	/** Which metadata field to use as task content (default: "title" or filename) */
	taskContentFromMetadata: string;
	/** Default status for tasks created from metadata (default: " " for incomplete) */
	defaultTaskStatus: string;
	/** Whether to use worker for file parsing performance */
	enableWorkerProcessing: boolean;
	/** Whether to enable mtime-based cache optimization */
	enableMtimeOptimization: boolean;
	/** Maximum number of files to track in mtime cache */
	mtimeCacheSize: number;
}

/** Timeline Sidebar Settings */
export interface TimelineSidebarSettings {
	enableTimelineSidebar: boolean;
	autoOpenOnStartup: boolean;
	showCompletedTasks: boolean;
	focusModeByDefault: boolean;
	maxEventsToShow: number;
	// Quick input collapse settings
	quickInputCollapsed: boolean;
	quickInputDefaultHeight: number;
	quickInputAnimationDuration: number;
	quickInputCollapseOnCapture: boolean;
	quickInputShowQuickActions: boolean;
}

/** Task Timer Metadata Detection Settings */
export interface TaskTimerMetadataDetection {
	frontmatter: string;
	folders: string[];
	tags: string[];
}

/** Task Timer Settings */
export interface TaskTimerSettings {
	enabled: boolean;
	metadataDetection: TaskTimerMetadataDetection;
	timeFormat: string;
	blockRefPrefix: string;
}

/** OnCompletion Settings */
export interface OnCompletionSettings {
	/** Whether onCompletion functionality is enabled */
	enableOnCompletion: boolean;
	/** Default archive file path for archive operations */
	defaultArchiveFile: string;
	/** Default archive section name */
	defaultArchiveSection: string;
	/** Whether to show advanced configuration options in UI */
	showAdvancedOptions: boolean;
}

/** File Filter Settings */
export interface FileFilterRule {
	type: "file" | "folder" | "pattern";
	path: string;
	enabled: boolean;
	scope?: "both" | "inline" | "file"; // per-rule scope (default both)
}

export enum FilterMode {
	WHITELIST = "whitelist",
	BLACKLIST = "blacklist",
}

export interface FileFilterScopeControls {
	inlineTasksEnabled: boolean;
	fileTasksEnabled: boolean;
}

export interface FileFilterSettings {
	enabled: boolean;
	mode: FilterMode;
	rules: FileFilterRule[];
	scopeControls?: FileFilterScopeControls;
}

/** MCP Server Configuration */
export interface McpServerConfig {
	enabled: boolean;
	port: number;
	host: string;
	authToken: string;
	enableCors: boolean;
	logLevel: "debug" | "info" | "warn" | "error";
}

/** Notifications settings */
export interface NotificationSettings {
	enabled: boolean;
	/** Send a single daily summary for today's tasks at specified time */
	dailySummary: {
		enabled: boolean;
		time: string; // HH:mm (24h)
	};
	/** Notify at individual task due time (with optional lead) */
	perTask: {
		enabled: boolean;
		leadMinutes: number; // minutes before due
	};
}

/** Desktop integration settings */
export interface DesktopIntegrationSettings {
	/** Try to show a tray/status item (desktop only). Real system tray may not be available; plugin will fall back to status bar. */
	enableTray: boolean;
	/** Where to show the tray indicator: system tray, Obsidian status bar, or both */
	trayMode?: "system" | "status" | "both";
}

/** Define the main settings structure */
export interface ChangelogSettings {
	enabled: boolean;
	lastVersion: string;
}

export interface TaskProgressBarSettings {
	// General Settings (Example)
	progressBarDisplayMode: "none" | "graphical" | "text" | "both";
	supportHoverToShowProgressInfo: boolean;
	addProgressBarToNonTaskBullet: boolean;
	addTaskProgressBarToHeading: boolean;
	addProgressBarToProjectsView: boolean;
	enableProgressbarInReadingMode: boolean;
	countSubLevel: boolean;
	displayMode: string; // e.g., 'percentage', 'bracketPercentage', 'fraction', 'bracketFraction', 'detailed', 'custom', 'range-based'
	customFormat?: string;
	showPercentage: boolean;
	customizeProgressRanges: boolean;
	progressRanges: Array<{ min: number; max: number; text: string }>;
	allowCustomProgressGoal: boolean;
	hideProgressBarBasedOnConditions: boolean;
	hideProgressBarTags: string;
	hideProgressBarFolders: string;
	hideProgressBarMetadata: string;
	showProgressBarBasedOnHeading: string;

	// Desktop integration and notifications
	notifications?: NotificationSettings;
	desktopIntegration?: DesktopIntegrationSettings;

	// Changelog Settings
	changelog: ChangelogSettings;

	// Project Tree View Settings
	projectViewDefaultMode: "list" | "tree";
	projectTreeAutoExpand: boolean;
	projectTreeShowEmptyFolders: boolean;
	projectPathSeparator: string;

	// File Metadata Inheritance Settings
	fileMetadataInheritance: FileMetadataInheritanceConfig;

	// Checkbox Status Settings
	autoCompleteParent: boolean;
	markParentInProgressWhenPartiallyComplete: boolean;
	markParentAbandonedWhenAllAbandoned: boolean;
	taskStatuses: TaskStatusConfig;
	countOtherStatusesAs: string; // e.g., 'notStarted', 'abandoned', etc.
	excludeTaskMarks: string;
	countAbandonedAsCompleted: boolean; // Count abandoned tasks as completed in progress bars
	useOnlyCountMarks: boolean;
	onlyCountTaskMarks: string;
	enableTaskStatusSwitcher: boolean;
	enableIndicatorWithCheckbox: boolean; // Merge status indicator functionality with checkbox
	enableCustomTaskMarks: boolean;
	enableTextMarkInSourceMode: boolean;
	enableCycleCompleteStatus: boolean; // Enable cycling through task statuses when clicking on task checkboxes
	taskStatusCycle: string[]; // @deprecated Use statusCycles instead
	taskStatusMarks: TaskStatusCycle; // @deprecated Use statusCycles instead
	excludeMarksFromCycle: string[]; // @deprecated Use statusCycles instead

	/** Multiple status cycles configuration (replaces taskStatusCycle/taskStatusMarks) */
	statusCycles?: StatusCycle[];

	enableTaskGeniusIcons: boolean;

	// Priority & Date Settings
	enablePriorityPicker: boolean;
	enablePriorityKeyboardShortcuts: boolean;
	enableDatePicker: boolean;

	// Date Parsing Settings
	customDateFormats: string[];
	enableCustomDateFormats: boolean;
	recurrenceDateBase: "due" | "scheduled" | "current"; // Base date for calculating next recurrence

	// Task Filter Settings
	taskFilter: TaskFilterSettings;

	// Completed Task Mover Settings
	completedTaskMover: CompletedTaskMoverSettings;

	// Task Gutter Settings
	taskGutter: TaskGutterSettings;

	// Quick Capture Settings
	quickCapture: QuickCaptureSettings;

	// Workflow Settings
	workflow: WorkflowSettings;

	// Index Related
	useDailyNotePathAsDate: boolean;
	dailyNoteFormat: string;
	useAsDateType: "due" | "start" | "scheduled";
	dailyNotePath: string;
	preferMetadataFormat: "dataview" | "tasks";

	// Task Parser Configuration
	projectTagPrefix: Record<"dataview" | "tasks", string>; // Configurable project tag prefix (default: "project")
	contextTagPrefix: Record<"dataview" | "tasks", string>; // Configurable context tag prefix (default: "context")
	areaTagPrefix: Record<"dataview" | "tasks", string>; // Configurable area tag prefix (default: "area")

	// Enhanced Project Configuration
	projectConfig: ProjectConfiguration;

	// File Parsing Configuration (DEPRECATED - use fileSource instead)
	fileParsingConfig: FileParsingConfiguration;

	// Date Settings
	useRelativeTimeForDate: boolean;

	// Ignore all tasks behind heading
	ignoreHeading: string;

	// Focus all tasks behind heading
	focusHeading: string;

	// Indexer and View Settings
	enableIndexer: boolean; // Enable Task Genius indexer for whole vault scanning
	enableView: boolean; // Enable Task Genius sidebar views
	enableInlineEditor: boolean; // Enable inline editing in task views
	enableDynamicMetadataPositioning: boolean; // Enable intelligent metadata positioning based on content length
	defaultViewMode: "list" | "tree"; // Global default view mode for all views
	viewConfiguration: ViewConfig[]; // Manages order, visibility, basic info, AND filter rules

	// Global Filter Settings
	globalFilterRules: ViewFilterRule; // Global filter rules that apply to all Views by default

	// Review Settings
	reviewSettings: Record<string, ProjectReviewSetting>;

	// Reward Settings (NEW)
	rewards: RewardSettings;

	// Habit Settings
	habit: HabitSettings;

	// Filter Configuration Settings
	filterConfig: FilterConfigSettings;

	// Sorting Settings
	sortTasks: boolean; // Enable/disable task sorting feature
	sortCriteria: SortCriterion[]; // Array defining the sorting order

	// Auto Date Manager Settings
	autoDateManager: AutoDateManagerSettings;

	// Beta Test Settings
	betaTest?: BetaTestSettings;

	// Experimental Settings
	experimental?: ExperimentalSettings;

	// Fluent Views Settings
	fluentView?: FluentViewSettings;

	// ICS Calendar Integration Settings
	icsIntegration: IcsManagerConfig;

	// Timeline Sidebar Settings
	timelineSidebar: TimelineSidebarSettings;

	// File Filter Settings
	fileFilter: FileFilterSettings;

	// OnCompletion Settings
	onCompletion: OnCompletionSettings;

	// Time Parsing Settings
	timeParsing: EnhancedTimeParsingConfig;

	// Task Timer Settings
	taskTimer: TaskTimerSettings;

	// MCP Integration Settings
	mcpIntegration?: McpServerConfig;

	// Onboarding Settings
	onboarding?: {
		completed: boolean;
		version: string;
		configMode: "beginner" | "advanced" | "power" | "custom";
		skipOnboarding?: boolean;
		completedAt?: string;
	};

	// FileSource Settings
	fileSource: FileSourceConfiguration;

	// Workspace Settings
	workspaces?: WorkspacesConfig;

	// Custom Calendar Views Settings
	customCalendarViews?: CustomCalendarViewConfig[];

	// Migration metadata. Written by the MigrationRegistry on successful run.
	// Phase 0 W1 — used to gate version-keyed migration steps.
	_meta?: {
		/** Plugin version of the last successful migration run, semver. */
		lastMigratedVersion?: string;
	};
}

/** Define the default settings */
export const DEFAULT_SETTINGS: TaskProgressBarSettings = {
	changelog: {
		enabled: true,
		lastVersion: "",
	},
	// General Defaults
	progressBarDisplayMode: "both",
	supportHoverToShowProgressInfo: false,
	addProgressBarToNonTaskBullet: false,
	addTaskProgressBarToHeading: false,
	addProgressBarToProjectsView: false,
	enableProgressbarInReadingMode: false,

	// Desktop integration and notifications defaults
	notifications: {
		enabled: false,
		dailySummary: { enabled: true, time: "09:00" },
		perTask: { enabled: false, leadMinutes: 10 },
	},
	desktopIntegration: { enableTray: false },
	countSubLevel: false,
	displayMode: "bracketFraction",
	customFormat: "[{{COMPLETED}}/{{TOTAL}}]",
	showPercentage: false,
	customizeProgressRanges: false,
	progressRanges: [
		{ min: 0, max: 20, text: t("Just started") + " {{PROGRESS}}%" },
		{ min: 20, max: 40, text: t("Making progress") + " {{PROGRESS}}% " },
		{ min: 40, max: 60, text: t("Half way") + " {{PROGRESS}}% " },
		{ min: 60, max: 80, text: t("Good progress") + " {{PROGRESS}}% " },
		{ min: 80, max: 100, text: t("Almost there") + " {{PROGRESS}}% " },
	],
	allowCustomProgressGoal: false,
	hideProgressBarBasedOnConditions: false,
	hideProgressBarTags: "no-progress,hide-progress",
	hideProgressBarFolders: "",
	hideProgressBarMetadata: "hide-progress-bar",
	showProgressBarBasedOnHeading: "",

	// Project Tree View Settings Defaults
	projectViewDefaultMode: "list",
	projectTreeAutoExpand: false,
	projectTreeShowEmptyFolders: false,
	projectPathSeparator: "/",

	// Checkbox Status Defaults
	autoCompleteParent: false,
	markParentInProgressWhenPartiallyComplete: false,
	markParentAbandonedWhenAllAbandoned: false,
	taskStatuses: {
		completed: "x|X",
		inProgress: ">|/",
		abandoned: "-",
		planned: "?",
		notStarted: " ",
	},
	countOtherStatusesAs: "notStarted",
	excludeTaskMarks: "",
	countAbandonedAsCompleted: false,
	useOnlyCountMarks: false,
	onlyCountTaskMarks: "x|X|>|/", // Default example
	enableTaskStatusSwitcher: false,
	enableIndicatorWithCheckbox: false, // Default to showing separate indicator
	enableCustomTaskMarks: false,
	enableTextMarkInSourceMode: false,
	enableCycleCompleteStatus: false,
	taskStatusCycle: [
		"Not Started",
		"In Progress",
		"Completed",
		"Abandoned",
		"Planned",
	],
	taskStatusMarks: {
		"Not Started": " ",
		"In Progress": "/",
		Completed: "x",
		Abandoned: "-",
		Planned: "?",
	},
	excludeMarksFromCycle: [],

	// Multiple status cycles (new feature)
	statusCycles: [
		{
			id: "default-cycle",
			name: t("Default Cycle"),
			description: t("Standard task lifecycle with all states"),
			priority: 0,
			cycle: [
				"Not Started",
				"In Progress",
				"Completed",
				"Abandoned",
				"Planned",
			],
			marks: {
				"Not Started": " ",
				"In Progress": "/",
				Completed: "x",
				Abandoned: "-",
				Planned: "?",
			},
			enabled: true,
		},
	],

	enableTaskGeniusIcons: false,

	// Priority & Date Defaults
	enablePriorityPicker: false,
	enablePriorityKeyboardShortcuts: false,
	enableDatePicker: false,
	recurrenceDateBase: "due",

	// Task Filter Defaults
	taskFilter: {
		enableTaskFilter: false,
		presetTaskFilters: [], // Start empty, maybe add defaults later or via a reset button
	},

	// Task Gutter Defaults
	taskGutter: {
		enableTaskGutter: false,
	},

	// Completed Task Mover Defaults
	completedTaskMover: {
		enableCompletedTaskMover: false,
		taskMarkerType: "date",
		versionMarker: "version 1.0",
		dateMarker: t("archived on") + " {{date}}",
		customMarker: t("moved") + " {{DATE:YYYY-MM-DD HH:mm}}",
		treatAbandonedAsCompleted: false,
		completeAllMovedTasks: true,
		withCurrentFileLink: true,
		// Auto-move defaults for completed tasks
		enableAutoMove: false,
		defaultTargetFile: "Archive.md",
		defaultInsertionMode: "end",
		defaultHeadingName: "Completed Tasks",
		// Incomplete Task Mover Defaults
		enableIncompletedTaskMover: true,
		incompletedTaskMarkerType: "date",
		incompletedVersionMarker: "version 1.0",
		incompletedDateMarker: t("moved on") + " {{date}}",
		incompletedCustomMarker: t("moved") + " {{DATE:YYYY-MM-DD HH:mm}}",
		withCurrentFileLinkForIncompleted: true,
		// Auto-move defaults for incomplete tasks
		enableIncompletedAutoMove: false,
		incompletedDefaultTargetFile: "Backlog.md",
		incompletedDefaultInsertionMode: "end",
		incompletedDefaultHeadingName: "Incomplete Tasks",
	},

	// Quick Capture Defaults
	quickCapture: {
		enableQuickCapture: false,
		targetFile: "QuickCapture.md",
		placeholder: t("Capture your thoughts..."),
		appendToFile: "append",
		targetType: "fixed",
		targetHeading: "",
		dailyNoteSettings: {
			format: "YYYY-MM-DD",
			folder: "",
			template: "",
		},
		enableMinimalMode: false,
		minimalModeSettings: {
			suggestTrigger: "/",
		},
		defaultTags: "",
		// New enhanced settings defaults
		keepOpenAfterCapture: false,
		rememberLastMode: true,
		lastUsedMode: "checkbox",
		defaultFileNameTemplate: "{{DATE:YYYY-MM-DD}} - Task",
		defaultFileLocation: "",
		fileNameTemplates: [
			{ name: "{{DATE:YYYY-MM-DD}}", template: "{{DATE:YYYY-MM-DD}}" },
			{
				name: "{{DATE:YYYY-MM-DD}} - Meeting",
				template: "{{DATE:YYYY-MM-DD}} - Meeting",
			},
			{
				name: "{{DATE:YYYY-MM-DD}} - Task",
				template: "{{DATE:YYYY-MM-DD}} - Task",
			},
			{
				name: "Project - {{DATE:YYYY-MM}}",
				template: "Project - {{DATE:YYYY-MM}}",
			},
			{
				name: "Notes - {{DATE:YYYY-MM-DD-HHmm}}",
				template: "Notes - {{DATE:YYYY-MM-DD-HHmm}}",
			},
		],
		createFileMode: {
			defaultFolder: "",
			useTemplate: false,
			templateFolder: "",
			templateFile: "",
			writeContentTagsToFrontmatter: false,
		},
		// Timer integration
		autoStartTimer: false,
	},

	// Workflow Defaults
	workflow: {
		enableWorkflow: false,
		autoAddTimestamp: false,
		timestampFormat: "YYYY-MM-DD HH:mm:ss",
		removeTimestampOnTransition: false,
		calculateSpentTime: false,
		spentTimeFormat: "HH:mm:ss",
		calculateFullSpentTime: false,
		autoRemoveLastStageMarker: false,
		autoAddNextTask: false,
		definitions: [
			{
				id: "project_workflow",
				name: t("Project Workflow"),
				description: t("Standard project management workflow"),
				stages: [
					{
						id: "planning",
						name: t("Planning"),
						type: "linear",
						next: "in_progress",
					},
					{
						id: "in_progress",
						name: t("In Progress"),
						type: "cycle",
						subStages: [
							{
								id: "development",
								name: t("Development"),
								next: "testing",
							},
							{
								id: "testing",
								name: t("Testing"),
								next: "development",
							},
						],
						canProceedTo: ["review", "cancelled"],
					},
					{
						id: "review",
						name: t("Review"),
						type: "cycle",
						canProceedTo: ["in_progress", "completed"],
					},
					{
						id: "completed",
						name: t("Completed"),
						type: "terminal",
					},
					{
						id: "cancelled",
						name: t("Cancelled"),
						type: "terminal",
					},
				],
				metadata: {
					version: "1.0",
					created: "2024-03-20",
					lastModified: "2024-03-20",
				},
			},
		],
	},

	// Index Related Defaults
	useDailyNotePathAsDate: false,
	dailyNoteFormat: "yyyy-MM-dd",
	useAsDateType: "due",
	dailyNotePath: "",
	preferMetadataFormat: "tasks",

	// Task Parser Configuration
	projectTagPrefix: {
		tasks: "project",
		dataview: "project",
	},
	contextTagPrefix: {
		tasks: "@",
		dataview: "context",
	},
	areaTagPrefix: {
		tasks: "area",
		dataview: "area",
	},

	// File Metadata Inheritance Defaults
	fileMetadataInheritance: {
		enabled: true,
		inheritFromFrontmatter: true,
		inheritFromFrontmatterForSubtasks: false,
	},

	projectConfig: {
		enableEnhancedProject: false,
		pathMappings: [],
		metadataConfig: {
			metadataKey: "project",
			enabled: false,
			detectionMethods: [
				{
					type: "metadata",
					propertyKey: "project",
					enabled: false,
				},
				{
					type: "tag",
					propertyKey: "project",
					enabled: false,
				},
				{
					type: "link",
					propertyKey: "category",
					linkFilter: "",
					enabled: false,
				},
			],
		},
		configFile: {
			fileName: "project.md",
			searchRecursively: false,
			enabled: false,
		},
		metadataMappings: [],
		defaultProjectNaming: {
			strategy: "filename" as const,
			stripExtension: false,
			enabled: false,
		},
	},

	// File Parsing Configuration
	fileParsingConfig: {
		enableFileMetadataParsing: false,
		metadataFieldsToParseAsTasks: ["dueDate", "todo", "complete", "task"],
		enableTagBasedTaskParsing: false,
		tagsToParseAsTasks: ["#todo", "#task", "#action", "#due"],
		taskContentFromMetadata: "title",
		defaultTaskStatus: " ",
		enableWorkerProcessing: true,
		enableMtimeOptimization: true,
		mtimeCacheSize: 10000,
	},

	// Date Settings
	useRelativeTimeForDate: false,

	// Ignore all tasks behind heading
	ignoreHeading: "",

	// Focus all tasks behind heading
	focusHeading: "",

	// Indexer and View Defaults
	enableIndexer: true, // Enable indexer by default
	enableView: true, // Enable view by default
	enableInlineEditor: true, // Enable inline editing by default
	enableDynamicMetadataPositioning: false, // Enable intelligent metadata positioning by default
	defaultViewMode: "list", // Global default view mode for all views

	// Global Filter Defaults
	globalFilterRules: {}, // Empty global filter rules by default

	viewConfiguration: [
		{
			id: "inbox",
			name: t("Inbox"),
			icon: "inbox",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: true,
			filterRules: {},
			filterBlanks: false,
		},
		{
			id: "working-on",
			name: t("Working On"),
			icon: "timer",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: true,
			filterRules: {},
			filterBlanks: false,
		},
		{
			id: "forecast",
			name: t("Forecast"),
			icon: "calendar-days",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: true,
			filterRules: {},
			filterBlanks: false,
			specificConfig: {
				viewType: "forecast",
				firstDayOfWeek: undefined, // Use locale default initially
				hideWeekends: false, // Show weekends by default
				showCompletedOnCompletionDate: false,
			},
		},
		{
			id: "projects",
			name: t("Projects"),
			icon: "folders",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: false,
			filterRules: {},
			filterBlanks: false,
		},
		{
			id: "tags",
			name: t("Tags"),
			icon: "tag",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: false,
			filterRules: {},
			filterBlanks: false,
		},
		{
			id: "flagged",
			name: t("Flagged"),
			icon: "flag",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: true,
			filterRules: {},
			filterBlanks: false,
		},
		{
			id: "review",
			name: t("Review"),
			icon: "eye",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: false,
			filterRules: {},
			filterBlanks: false,
		},
		{
			id: "calendar",
			name: t("Events"),
			icon: "calendar",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: false,
			filterRules: {},
			filterBlanks: false,
			region: "bottom", // 底部区域
			specificConfig: {
				viewType: "calendar",
				firstDayOfWeek: undefined, // Use locale default initially
				hideWeekends: false, // Show weekends by default
				showWorkingHoursOnly: false, // Show all hours by default
				workingHoursStart: 9, // Default: 9 AM
				workingHoursEnd: 18, // Default: 6 PM
			},
		},
		{
			id: "kanban",
			name: t("Status"),
			icon: "kanban",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: false,
			filterRules: {},
			filterBlanks: false,
			region: "bottom", // 底部区域
			specificConfig: {
				viewType: "kanban",
				showCheckbox: true, // Example default, adjust if needed
				hideEmptyColumns: false,
				defaultSortField: "priority",
				defaultSortOrder: "desc",
				groupBy: "status", // Default to status-based columns
			},
		},
		{
			id: "gantt",
			name: t("Plan"),
			icon: "chart-gantt",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: false,
			filterRules: {},
			filterBlanks: false,
			region: "bottom", // 底部区域
			specificConfig: {
				viewType: "gantt",
				showTaskLabels: true,
				useMarkdownRenderer: true,
			},
		},
		{
			id: "habit",
			name: t("Habit"),
			icon: "calendar-clock",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: false,
			filterRules: {},
			filterBlanks: false,
			region: "bottom", // 底部区域
		},
		{
			id: "table",
			name: t("Table"),
			icon: "table",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: false,
			filterRules: {},
			filterBlanks: false,
			specificConfig: {
				viewType: "table",
				enableTreeView: true,
				enableLazyLoading: true,
				pageSize: 50,
				enableInlineEditing: true,
				visibleColumns: [
					"status",
					"content",
					"priority",
					"dueDate",
					"startDate",
					"scheduledDate",
					"tags",
					"project",
					"context",
					"filePath",
				],
				columnWidths: {
					status: 80,
					content: 300,
					priority: 100,
					dueDate: 120,
					startDate: 120,
					scheduledDate: 120,
					createdDate: 120,
					completedDate: 120,
					tags: 150,
					project: 150,
					context: 120,
					recurrence: 120,
					estimatedTime: 120,
					actualTime: 120,
					filePath: 200,
				},
				sortableColumns: true,
				resizableColumns: true,
				showRowNumbers: true,
				enableRowSelection: true,
				enableMultiSelect: true,
				defaultSortField: "",
				defaultSortOrder: "asc",
			},
		},
		{
			id: "quadrant",
			name: t("Matrix"),
			icon: "layout-grid",
			type: "default",
			visible: true,
			hideCompletedAndAbandonedTasks: false,
			filterRules: {},
			filterBlanks: false,
			specificConfig: {
				viewType: "quadrant",
				hideEmptyQuadrants: false,
				autoUpdatePriority: true,
				autoUpdateTags: true,
				showTaskCount: true,
				defaultSortField: "priority",
				defaultSortOrder: "desc",
				urgentTag: "#urgent",
				importantTag: "#important",
				urgentThresholdDays: 3,
				usePriorityForClassification: false,
				urgentPriorityThreshold: 4,
				importantPriorityThreshold: 3,
				customQuadrantColors: false,
				quadrantColors: {
					urgentImportant: "#dc3545",
					notUrgentImportant: "#28a745",
					urgentNotImportant: "#ffc107",
					notUrgentNotImportant: "#6c757d",
				},
			},
		},
	],

	// Review Settings
	reviewSettings: {},

	// Reward Settings Defaults (NEW)
	rewards: {
		enableRewards: false,
		rewardItems: [
			{
				id: "reward-tea",
				name: t("Drink a cup of good tea"),
				occurrence: "common",
				inventory: -1,
			}, // -1 for infinite
			{
				id: "reward-series-episode",
				name: t("Watch an episode of a favorite series"),
				occurrence: "rare",
				inventory: 20,
			},
			{
				id: "reward-champagne-project",
				name: t("Play a game"),
				occurrence: "legendary",
				inventory: 1,
				condition: "#project AND #milestone",
			},
			{
				id: "reward-chocolate-quick",
				name: t("Eat a piece of chocolate"),
				occurrence: "common",
				inventory: 10,
				condition: "#quickwin",
				imageUrl: "",
			}, // Add imageUrl example if needed
		],
		occurrenceLevels: [
			{ name: t("common"), chance: 70 },
			{ name: t("rare"), chance: 25 },
			{ name: t("legendary"), chance: 5 },
		],
		showRewardType: "modal",
	},

	// Habit Settings
	habit: {
		enableHabits: false,
		habits: [],
	},

	// Filter Configuration Defaults
	filterConfig: {
		enableSavedFilters: true,
		savedConfigs: [],
	},

	// Sorting Defaults
	sortTasks: true, // Default to enabled
	sortCriteria: [
		// Default sorting criteria
		{ field: "completed", order: "asc" }, // 未完成任务优先 (false < true)
		{ field: "status", order: "asc" },
		{ field: "priority", order: "asc" },
		{ field: "dueDate", order: "asc" },
	],

	// Auto Date Manager Defaults
	autoDateManager: {
		enabled: false,
		manageCompletedDate: true,
		manageStartDate: true,
		manageCancelledDate: true,
		completedDateFormat: "YYYY-MM-DD",
		startDateFormat: "YYYY-MM-DD",
		cancelledDateFormat: "YYYY-MM-DD",
		completedDateMarker: "✅",
		startDateMarker: "🛫",
		cancelledDateMarker: "❌",
	},

	// Beta Test Defaults
	betaTest: {
		enableBaseView: false,
	},

	// ICS Calendar Integration Defaults
	icsIntegration: {
		sources: [],
		globalRefreshInterval: 60, // 1 hour
		maxCacheAge: 24, // 24 hours
		enableBackgroundRefresh: false,
		networkTimeout: 30, // 30 seconds
		maxEventsPerSource: 1000,
		showInCalendar: false,
		showInTaskLists: false,
		defaultEventColor: "#3b82f6", // Blue color
	},

	// Timeline Sidebar Defaults
	timelineSidebar: {
		enableTimelineSidebar: true,
		autoOpenOnStartup: false,
		showCompletedTasks: true,
		focusModeByDefault: false,
		maxEventsToShow: 100,
		// Quick input collapse defaults
		quickInputCollapsed: false,
		quickInputDefaultHeight: 150,
		quickInputAnimationDuration: 300,
		quickInputCollapseOnCapture: false,
		quickInputShowQuickActions: true,
	},

	// File Filter Defaults
	fileFilter: {
		enabled: false,
		mode: FilterMode.BLACKLIST,
		rules: [
			// No default rules - let users explicitly choose via preset templates
		],
		scopeControls: {
			inlineTasksEnabled: true,
			fileTasksEnabled: true,
		},
	},

	// OnCompletion Defaults
	onCompletion: {
		enableOnCompletion: true,
		defaultArchiveFile: "Archive/Completed Tasks.md",
		defaultArchiveSection: "Completed Tasks",
		showAdvancedOptions: false,
	},

	// Time Parsing Defaults
	timeParsing: {
		enabled: true,
		supportedLanguages: ["en", "zh"],
		dateKeywords: {
			start: [
				"start",
				"begin",
				"from",
				"starting",
				"begins",
				"开始",
				"从",
				"起始",
				"起",
				"始于",
				"自",
			],
			due: [
				"due",
				"deadline",
				"by",
				"until",
				"before",
				"expires",
				"ends",
				"截止",
				"到期",
				"之前",
				"期限",
				"最晚",
				"结束",
				"终止",
				"完成于",
			],
			scheduled: [
				"scheduled",
				"on",
				"at",
				"planned",
				"set for",
				"arranged",
				"安排",
				"计划",
				"在",
				"定于",
				"预定",
				"约定",
				"设定",
			],
		},
		removeOriginalText: true,
		perLineProcessing: true,
		realTimeReplacement: true,
		// Enhanced time parsing configuration
		timePatterns: {
			singleTime: [
				/\b([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\b/g, // 24-hour format
				/\b(1[0-2]|0?[1-9]):([0-5]\d)(?::([0-5]\d))?\s*(AM|PM|am|pm)\b/g, // 12-hour format
			],
			timeRange: [
				/\b([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\s*[-~～]\s*([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\b/g, // 24-hour range
				/\b(1[0-2]|0?[1-9]):([0-5]\d)(?::([0-5]\d))?\s*(AM|PM|am|pm)?\s*[-~～]\s*(1[0-2]|0?[1-9]):([0-5]\d)(?::([0-5]\d))?\s*(AM|PM|am|pm)\b/g, // 12-hour range
			],
			rangeSeparators: ["-", "~", "～", " - ", " ~ ", " ～ "],
		},
		timeDefaults: {
			preferredFormat: "24h" as const,
			defaultPeriod: "AM" as const,
			midnightCrossing: "next-day" as const,
		},
	},

	// Task Timer Defaults
	taskTimer: {
		enabled: false,
		metadataDetection: {
			frontmatter: "task-timer",
			folders: [],
			tags: ["timer", "tracked"],
		},
		timeFormat: "{h}hrs {m}mins",
		blockRefPrefix: "timer",
	},

	// Custom Date Format Defaults
	enableCustomDateFormats: false,
	customDateFormats: [],

	// Experimental Defaults

	// Onboarding Defaults
	onboarding: {
		completed: false,
		version: "",
		configMode: "beginner",
		skipOnboarding: false,
		completedAt: "",
	},

	// FileSource Defaults - Import from FileSourceConfig
	fileSource: {
		enabled: false,
		recognitionStrategies: {
			metadata: {
				enabled: true,
				taskFields: ["dueDate", "status", "priority", "assigned"],
				requireAllFields: false,
			},
			tags: {
				enabled: true,
				taskTags: ["#task", "#actionable", "#todo"],
				matchMode: "exact",
			},
			templates: {
				enabled: false,
				templatePaths: ["Templates/Task Template.md"],
				checkTemplateMetadata: true,
			},
			paths: {
				enabled: false,
				taskPaths: ["Projects/", "Tasks/"],
				matchMode: "prefix",
			},
		},
		metadataMappings: [],
		fileTaskProperties: {
			contentSource: "filename",
			stripExtension: true,
			defaultStatus: " ",
			defaultPriority: undefined,
			preferFrontmatterTitle: true,
		},
		relationships: {
			enableChildRelationships: true,
			enableMetadataInheritance: true,
			inheritanceFields: ["project", "priority", "context"],
		},
		performance: {
			enableWorkerProcessing: true,
			enableCaching: true,
			cacheTTL: 300000,
		},
		statusMapping: {
			enabled: true,
			metadataToSymbol: {
				completed: "x",
				done: "x",
				finished: "x",
				"in-progress": "/",
				"in progress": "/",
				doing: "/",
				planned: "?",
				todo: "?",
				cancelled: "-",
				"not-started": " ",
				"not started": " ",
			},
			symbolToMetadata: {
				x: "completed",
				X: "completed",
				"/": "in-progress",
				">": "in-progress",
				"?": "planned",
				"-": "cancelled",
				" ": "not-started",
			},
			autoDetect: true,
			caseSensitive: false,
		},
	},

	fluentView: {
		enableFluent: true,
		workspaces: [
			{
				id: "default",
				name: "Default",
				color: "#3498db",
			},
		],
		fluentConfig: {
			enableWorkspaces: true,
			defaultWorkspace: "default",
			maxOtherViewsBeforeOverflow: 5,
		},
		useWorkspaceSideLeaves: false,
	},

	// Custom Calendar Views Defaults
	customCalendarViews: [],
};

// Helper function to get view settings safely
export function getViewSettingOrDefault(
	plugin: TaskProgressBarPlugin,
	viewId: ViewMode,
): ViewConfig {
	const viewConfiguration =
		plugin.settings.viewConfiguration || DEFAULT_SETTINGS.viewConfiguration;

	// First check if the view exists in user settings
	const savedConfig = viewConfiguration.find((v) => v.id === viewId);

	// Then check if it exists in default settings
	const defaultConfig = DEFAULT_SETTINGS.viewConfiguration.find(
		(v) => v.id === viewId,
	);

	// If neither exists, create a fallback default for custom views
	// IMPORTANT: Fallback needs to determine if it *should* have specificConfig based on ID pattern or other logic if possible.
	// For simplicity now, fallback won't have specificConfig unless explicitly added later for new custom types.
	const fallbackConfig: ViewConfig = {
		// Explicitly type fallback
		id: viewId,
		name: viewId, // Consider using a better default name generation
		icon: "list-plus",
		type: "custom",
		visible: true,
		filterBlanks: false,
		hideCompletedAndAbandonedTasks: false,
		filterRules: {},
		// No specificConfig for generic custom views by default
	};

	// Use default config if it exists, otherwise use fallback
	const baseConfig = defaultConfig || fallbackConfig;

	// Merge saved config onto base config
	const mergedConfig: ViewConfig = {
		// Explicitly type merged
		...baseConfig,
		...(savedConfig || {}), // Spread saved config properties, overriding base
		// Explicitly handle merging filterRules
		filterRules: savedConfig?.filterRules
			? {
					...(baseConfig.filterRules || {}), // Start with base's filterRules
					...savedConfig.filterRules, // Override with saved filterRules properties
				}
			: baseConfig.filterRules || {}, // If no saved filterRules, use base's
		// Merge specificConfig: Saved overrides default, default overrides base (which might be fallback without specificConfig)
		// Ensure that the spread of savedConfig doesn't overwrite specificConfig object entirely if base has one and saved doesn't.
		specificConfig:
			savedConfig?.specificConfig !== undefined
				? {
						// If saved has specificConfig, merge it onto base's
						...(baseConfig.specificConfig || {}),
						...savedConfig.specificConfig,
					}
				: baseConfig.specificConfig, // Otherwise, just use base's specificConfig (could be undefined)
	};

	// Ensure essential properties exist even if defaults are weird
	mergedConfig.filterRules = mergedConfig.filterRules || {};

	// Remove duplicate gantt view if it exists in the default settings
	if (viewId === "gantt" && Array.isArray(viewConfiguration)) {
		const ganttViews = viewConfiguration.filter((v) => v.id === "gantt");
		if (ganttViews.length > 1) {
			// Keep only the first gantt view
			const indexesToRemove = viewConfiguration
				.map((v, index) => (v.id === "gantt" ? index : -1))
				.filter((index) => index !== -1)
				.slice(1);

			for (const index of indexesToRemove.reverse()) {
				viewConfiguration.splice(index, 1);
			}

			// Save the updated configuration
			void plugin.saveSettings();
		}
	}

	return mergedConfig;
}

// Define saved filter configuration interface
export interface SavedFilterConfig {
	id: string;
	name: string;
	description?: string;
	filterState: RootFilterState;
	createdAt: string;
	updatedAt: string;
}

// Define filter configuration settings
export interface FilterConfigSettings {
	enableSavedFilters: boolean;
	savedConfigs: SavedFilterConfig[];
}
