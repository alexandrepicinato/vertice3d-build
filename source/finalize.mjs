import {renameSync} from 'node:fs';
renameSync(new URL('../index.html',import.meta.url),new URL('../app.html',import.meta.url));
