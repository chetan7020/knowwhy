import {execFileSync} from 'node:child_process';
import {copyFileSync} from 'node:fs';
execFileSync('zip',['-qr','dist/knowwhy-source.zip','src','core','server','scripts','tests','knowledge','public','package.json','package-lock.json','index.html','README.md','LICENSE','.gitignore','.env.example']);
copyFileSync('README.md','dist/README.md');
console.log('Packaged downloadable source and README.');
