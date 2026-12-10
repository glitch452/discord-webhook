#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { Command } from '@commander-js/extra-typings';

const fileName = /** @type {const} */ ({
  TYPES_ESM: 'index.d.ts',
  TYPES_CJS: 'index.d.cts',
  ESM: 'index.js',
  CJS: 'index.cjs',
  ENTRYPOINT: 'index.ts',
});

/**
 * @typedef {{
 *   types?: ExportsEntry;
 *   node?: ExportsEntry;
 *   require?: ExportsEntry;
 *   import?: ExportsEntry;
 *   default?: ExportsEntry;
 * } | string} ExportsEntry
 */

/**
 * A generator which walks directories starting at {@link directory} and yields relative directory paths for each directory
 * that includes an {@link entrypointFileName} file. The resulting paths are prefixed with the {@link relativeRoot}.
 * @param {string} directory The directory to start looking for index files from
 * @param {string=} relativeRoot The path to prefix each entrypoint with
 * @param {string=} entrypointFileName The name of the file that defines an entrypoint
 * @yields {string}
 * @returns {IterableIterator<string>}
 */
function* getEntrypointDirectories(directory, relativeRoot = '.', entrypointFileName = fileName.ENTRYPOINT) {
  const directoryContents = fs.readdirSync(directory, { withFileTypes: true });

  if (directoryContents.some((c) => c.isFile() && c.name === entrypointFileName)) {
    yield relativeRoot;
  }

  for (const dirent of directoryContents) {
    if (!dirent.isDirectory()) {
      continue;
    }

    const nextDirectory = path.join(directory, dirent.name);
    const nextPrefix = path.join(relativeRoot, dirent.name);
    yield* getEntrypointDirectories(nextDirectory, nextPrefix, entrypointFileName);
  }
}

/**
 * Create the exports object containing all the entrypoints
 * @param {IterableIterator<string>} entrypoints The list of relative entrypoint paths
 * @param {string=} buildDirectory The directory where the final build output files are located
 */
function createExports(entrypoints, buildDirectory = '.') {
  /**
   * @type {Record<string, ExportsEntry>}
   */
  const exports = {};

  for (const entrypoint of entrypoints) {
    const key = entrypoint.startsWith('.') ? entrypoint : `./${entrypoint}`;

    exports[key] = {
      // Note: `types` should be defined first. See https://nodejs.org/api/packages.html#community-conditions-definitions
      import: {
        types: `./${path.join(buildDirectory, entrypoint, fileName.TYPES_ESM)}`,
        import: `./${path.join(buildDirectory, entrypoint, fileName.ESM)}`,
      },
      require: {
        types: `./${path.join(buildDirectory, entrypoint, fileName.TYPES_CJS)}`,
        require: `./${path.join(buildDirectory, entrypoint, fileName.CJS)}`,
      },
      // Note: `default` should be defined last. See https://nodejs.org/api/packages.html#conditional-exports
      default: `./${path.join(buildDirectory, entrypoint, fileName.ESM)}`,
    };
  }

  return exports;
}

/**
 * Modifies and returns the package.json contents ready for publishing to npm
 * @param {Record<string, unknown>} packageJson The values of the package.json file
 * @param {Record<string, ExportsEntry>} exports The retrieved exports ready to be included in the bundle
 */
function preparePackageJson(packageJson, exports) {
  packageJson.type = 'module';
  packageJson.types = fileName.TYPES_ESM;
  packageJson.module = fileName.ESM;
  packageJson.main = fileName.CJS;
  packageJson.exports = exports;

  const propertiesToPurge = ['devDependencies', 'scripts', 'sideEffects', 'lint-staged'];

  for (const property of propertiesToPurge) {
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete packageJson[property];
  }
}

/**
 * Updates the package.json file in the working directory of the script by:
 * 1. Creating the outputs entrypoint definition based on the given args
 * 2. Pruning fields from the file that are not required for publishing
 * @param {string} sourceDirectoryArgument The location of the source files where the entrypoints reside
 * @param {string=} destinationDirectoryArgument The destination directory for the final package.json file. Default is the current working directory.
 * @param {string=} buildDirectoryArgument The relative location of the build output files, relative to package.json file. Default is the same directory as the package.json file
 */
function main(sourceDirectoryArgument, destinationDirectoryArgument = '.', buildDirectoryArgument = '.') {
  const packageJsonPath = path.join(process.cwd(), 'package.json');
  const packageJson = /** @type {Record<string, unknown>} */ (JSON.parse(fs.readFileSync(packageJsonPath).toString()));

  const sourceDirectory = path.isAbsolute(sourceDirectoryArgument)
    ? sourceDirectoryArgument
    : path.join(process.cwd(), sourceDirectoryArgument);
  const destinationDirectory = path.isAbsolute(destinationDirectoryArgument)
    ? destinationDirectoryArgument
    : path.join(process.cwd(), destinationDirectoryArgument);
  const buildDirectory = path.isAbsolute(buildDirectoryArgument)
    ? path.relative(process.cwd(), buildDirectoryArgument)
    : buildDirectoryArgument;
  const entrypoints = getEntrypointDirectories(sourceDirectory);

  const exports = createExports(entrypoints, buildDirectory);
  preparePackageJson(packageJson, exports);

  const packageJsonDistributionPath = path.join(destinationDirectory, 'package.json');
  const packageJsonString = JSON.stringify(packageJson, undefined, 2);
  fs.writeFileSync(packageJsonDistributionPath, packageJsonString);
}

new Command()
  .description('Copies required build files from source to the build output directory')
  .argument('<sourceDirectory>', 'The location of the source files where the entrypoints reside')
  .argument(
    '[destinationDirectory]',
    'The destination directory for the final package.json file. Default is the current working directory.',
  )
  .argument(
    '[buildDirectory]',
    'The relative location of the build output files, relative to package.json file. Default is the same directory as the package.json file',
  )
  .action((sourceDirectory, destinationDirectory, buildDirectory) => {
    performance.mark('start');
    console.info(`Running script "${path.basename(import.meta.filename)}" with arguments:`, {
      sourceDirectory,
      destinationDirectory,
      buildDirectory,
    });
    main(sourceDirectory, destinationDirectory, buildDirectory);
    console.info(' -- completed in', performance.measure('runtime', 'start').duration.toFixed(4), 'ms --\n');
  })
  .showHelpAfterError()
  .parse();
