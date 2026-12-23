// package.json from package-in.json. Its version: the changelog's latest (CHANGELOG.md's first "## 22.1.0-1") for a build
// of main or of a version's tag (RELEASE=1; the tag's is published); else the LLVM's and -dev.<this run's number>, never published.
import fs from 'node:fs';
const llvm = fs.readFileSync('../riscv-prefix/llvm-version', 'utf8').trim();
const latest = /^## (\S+)/m.exec(fs.readFileSync('../CHANGELOG.md', 'utf8'))?.[1];
const version = process.env.RELEASE === '1' ? latest : `${llvm}-dev.${process.env.GITHUB_RUN_NUMBER || 0}`;
if (!new RegExp(`^${llvm.replaceAll('.', '\\.')}-(dev\\.)?\\d+$`).test(version || '')) throw new Error(`the version ${version} is not the LLVM's, ${llvm}, and a build number`);
const pkg = JSON.parse(fs.readFileSync('package-in.json', 'utf8'));
pkg.version = version;
pkg.scripts.build += ` --define:VERSION=\\"${version}\\"`;
fs.writeFileSync('package.json', `${JSON.stringify(pkg, null, 2)}\n`);
console.log(`version ${version}`);
