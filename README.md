# clang-riscv

LLVM's clang and lld built for WebAssembly (WASI) with the RISC-V back end only, and a sysroot (clang's headers,
compiler-rt's builtins, picolibc) for RV32IMC with the ilp32 ABI: a processor with no floating-point unit and no atomic
instructions, as the ESP32-C3's. [Silinx](https://github.com/pmnmalo/Silinx) is to compile an ESP32-C3's bare-metal C
programs with it in the browser edition ([pmnmalo/Silinx#9232](https://github.com/pmnmalo/Silinx/issues/9232)).

It follows [pmnmalo/clang-arm](https://github.com/pmnmalo/clang-arm), itself
[YoWASP/clang](https://github.com/YoWASP/clang)'s recipe, with LLVM's own source (llvmorg-23.1.8) and YoWASP's WASI patch
ported to it (`patches/llvm-wasi.patch`), and is run by [@yowasp/runtime](https://github.com/YoWASP/runtime-js). The npm package is `@silinx/clang-riscv`.

## Use

```js
import { runClang, commands } from '@silinx/clang-riscv';
const FLAGS = ['--target=riscv32-unknown-none-elf', '-march=rv32imc_zicsr_zifencei', '-mabi=ilp32', '-O2', '-ffreestanding'];
let files = { 'main.c': '#include <stdint.h>\nint main(void) { return 0; }\n', 'link.ld': '…', 'startup.S': '…' };
files = await runClang(['clang', ...FLAGS, '-c', 'main.c', '-o', 'main.o'], files);
files = await runClang(['clang', ...FLAGS, '-c', 'startup.S', '-o', 'startup.o'], files);
files = await commands['ld.lld'](['-T', 'link.ld', 'startup.o', 'main.o', '-L/usr/riscv32-unknown-none-elf/lib',
  '--start-group', '-lc', '-lm', '-lclang_rt.builtins', '--end-group', '-o', 'prog.elf'], files);
```

`zicsr` and `zifencei` are named because `rv32imc` alone has neither the CSRs' instructions nor `fence.i`. The sysroot is at
`/usr` in the tools' file system: clang's headers in `/usr/include` (the common ones and RISC-V's), picolibc's in
`/usr/riscv32-unknown-none-elf/include`, and `libc.a`, `libm.a` and `libclang_rt.builtins.a` in
`/usr/riscv32-unknown-none-elf/lib`. A program that calls `malloc` defines `__heap_start` and `__heap_end` in its linker
script. The tools: `clang`, `ld.lld`, `ar`, `ranlib`, `nm`, `objcopy`, `objdump`, `readobj`, `size`, `strip`.

## Build

`./build.sh [native sysroot wasi]` on Linux (x86-64), then `npm/`: `node prepare.mjs && npm ci --ignore-scripts && npm run
all`. The sources are pinned in `build.sh` (each repository at its commit, wasi-sdk by its SHA-256), the packages that make
the npm package in `npm/package-lock.json` (each by its hash), and the workflow's actions by their commits. The runner's own
tools (its C++ compiler, CMake, Ninja) are Ubuntu 24.04's.

`.github/workflows/build.yml` builds the package on a pull request, on `main` and on a version's tag, tests it in Node
(`npm/test/test.mjs`) and leaves it as the run's artifact, `npm-package`. A pull request's package is a
`23.1.8-dev.<run>`; `main`'s and a tag's have the version at the top of [CHANGELOG.md](CHANGELOG.md). Only a tag's is
published.

## Publishing a version

A tag `v<version>` publishes it, by `build.yml`: there is no token and no secret in this repository.

1. Merge the change, with its new version at the top of CHANGELOG.md, and wait for the `build` run of `main` to pass. A run
   made from nothing takes some hours; the tag's starts from its cache.
2. Tag that commit of `main` with `v` and the version, and push the tag (for `23.1.8-1`):

   ```bash
   git tag v23.1.8-1 origin/main
   ```

   ```bash
   git push origin v23.1.8-1
   ```

3. The tag's run stops at once when the tag is not the changelog's latest version, when its commit is not on `main`, or when
   npm has that version already (`check-tag.sh`). Then it builds the package, tests it, and publishes that very file with its
   provenance.
4. npm may take some minutes to serve it. Check that what it serves is that file: this integrity is the one in the run's
   summary.

   ```bash
   npm view @silinx/clang-riscv@23.1.8-1 dist.integrity
   ```

npm takes the package from that workflow alone, by its
[trusted publishing](https://docs.npmjs.com/trusted-publishers). The package's settings on npmjs.com name the trusted
publisher (GitHub Actions) by four values:

| Field | Value |
|---|---|
| Organization or user | `pmnmalo` |
| Repository | `clang-riscv` |
| Workflow filename | `build.yml` |
| Environment name | `npm` |

The environment `npm` is this repository's (Settings ▸ Environments), open to the `v*` tags only. `build.yml` keeps its name:
npm's setting names it.

The first version, 22.1.0-1, was published by hand, from the artifact of a run of `main`: npm sets a trusted publisher only on
a package that exists. It has no provenance statement and no tag here.

## Licence

LLVM: Apache License v2.0 with LLVM Exceptions (LICENSE). This repository's scripts are under the same licence. YoWASP's
packaging: Apache-2.0 (npm/LICENSE-YoWASP.txt); @yowasp/runtime: ISC. picolibc: BSD-style licences. What else is linked into
the tools is in THIRD-PARTY-NOTICES.
