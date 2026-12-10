#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { Command } from '@commander-js/extra-typings';

/**
 * Copies required build files from source to the build output directory
 * @param {string} sourceDirectoryArgument The location of the source files, the root of where to copy FROM
 * @param {string} destinationDirectoryArgument The location of the destination files, the root of where to copy TO
 */
function main(sourceDirectoryArgument, destinationDirectoryArgument) {
  const sourceDirectory = path.isAbsolute(sourceDirectoryArgument)
    ? sourceDirectoryArgument
    : path.join(process.cwd(), sourceDirectoryArgument);
  const destinationDirectory = path.isAbsolute(destinationDirectoryArgument)
    ? destinationDirectoryArgument
    : path.join(process.cwd(), destinationDirectoryArgument);

  const files = ['README.md'];

  for (const file of files) {
    const source = path.join(sourceDirectory, file);
    const destination = path.join(destinationDirectory, file);
    fs.cpSync(source, destination, { recursive: true });
  }
}

new Command()
  .description('Copies required build files from source to the build output directory')
  .argument('[sourceDirectory]', 'The location of the source files, the root of where to copy FROM', '.')
  .argument('[destinationDirectory]', 'The location of the destination files, the root of where to copy TO', '.')
  .action((sourceDirectory, destinationDirectory) => {
    performance.mark('start');
    console.info(`Running script "${path.basename(import.meta.filename)}" with arguments:`, {
      sourceDirectory,
      destinationDirectory,
    });
    main(sourceDirectory, destinationDirectory);
    console.info(' -- completed in', performance.measure('runtime', 'start').duration.toFixed(4), 'ms --\n');
  })
  .showHelpAfterError()
  .parse();
