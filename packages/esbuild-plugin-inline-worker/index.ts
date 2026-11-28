import { type BuildOptions, type PluginBuild, build } from "esbuild";

export type InlineWorkerPluginConfig = {
	buildOptions?: BuildOptions;
	workerName?: string;
	workerArguments?: WorkerOptions;
};

export default function inlineWorkerPlugin(
	workerPluginConfig: InlineWorkerPluginConfig = {}
) {
	return {
		name: "esbuild-plugin-inline-worker",

		setup(build: PluginBuild) {
			build.onLoad(
				{ filter: /\.worker.(js|jsx|ts|tsx)$/ },
				async ({ path: workerPath }) => {
					// const workerCode = await fs.promises.readFile(workerPath, {
					//   encoding: 'utf-8',
					// });

					const workerCode = await buildWorker(
						workerPath,
						workerPluginConfig
					);
					return {
						contents: `import inlineWorker from '__inline-worker'
export default function Worker() {
  return inlineWorker(${JSON.stringify(workerCode)});
}
`,
						loader: "js",
					};
				}
			);

			const options: WorkerOptions = {
				name: workerPluginConfig.workerName || undefined,
				...workerPluginConfig.workerArguments,
			};

			const inlineWorkerFunctionCode = `
export default function inlineWorker(scriptText) {
  const blob = new Blob([scriptText], {type: 'text/javascript'});
  const url = URL.createObjectURL(blob);
  const worker = new Worker(url, ${JSON.stringify(options)});
  URL.revokeObjectURL(url);
  return worker;
}
`;

			build.onResolve({ filter: /^__inline-worker$/ }, ({ path }) => {
				return { path, namespace: "inline-worker" };
			});
			build.onLoad({ filter: /.*/, namespace: "inline-worker" }, () => {
				return { contents: inlineWorkerFunctionCode, loader: "js" };
			});
		},
	};
}

async function buildWorker(
	workerPath: string,
	pluginConfig: InlineWorkerPluginConfig
) {
	if (pluginConfig.buildOptions) {
		delete pluginConfig.buildOptions.entryPoints;
		delete pluginConfig.buildOptions.outfile;
		delete pluginConfig.buildOptions.outdir;
	}

	// Bundle in memory: only the code is needed, so nothing is written to a
	// cache directory and read back.
	const result = await build({
		entryPoints: [workerPath],
		bundle: true,
		minify: true,
		target: "es2017",
		format: "esm",
		...pluginConfig.buildOptions,
		write: false,
	});

	return result.outputFiles[0].text;
}
