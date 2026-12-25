import path from 'path';
import { mergeConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import baseConfig from './vite.offline.config';

const projectRoot = __dirname;

export default mergeConfig(baseConfig, {
  plugins: [viteSingleFile()],
  build: {
    outDir: path.resolve(projectRoot, 'client/public/single'),
    emptyOutDir: true,
  },
});
