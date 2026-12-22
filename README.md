# clang-riscv

LLVM's clang and lld built for WebAssembly (WASI) with the RISC-V back end only, and a sysroot (clang's headers,
compiler-rt's builtins, picolibc) for RV32IMC with the ilp32 ABI: a processor with no floating-point unit and no atomic
instructions, as the ESP32-C3's. [Silinx](https://github.com/pmnmalo/Silinx) is to compile an ESP32-C3's bare-metal C
programs with it in the browser edition ([pmnmalo/Silinx#9232](https://github.com/pmnmalo/Silinx/issues/9232)).

It follows [pmnmalo/clang-arm](https://github.com/pmnmalo/clang-arm), itself
[YoWASP/clang](https://github.com/YoWASP/clang)'s recipe and its LLVM (llvmorg-22.1.0 with YoWASP's WASI patch), and is run
by [@yowasp/runtime](https://github.com/YoWASP/runtime-js). The npm package is `@silinx/clang-riscv`.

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

`.github/workflows/build.yml` builds the package on a pull request and on `main`, tests it in Node (`npm/test/test.mjs`)
and leaves it as the run's artifact, `npm-package`. It has no secret and publishes nothing. A pull request's package is a
`22.1.0-dev.<run>`; `main`'s has the version at the top of [CHANGELOG.md](CHANGELOG.md).

## Publishing a version

By hand, by the owner of the `@silinx` scope on npm; there is no tag and no token in this repository.

1. Merge the change, with its version at the top of CHANGELOG.md, and wait for the `build` run of `main` to pass. A run
   made from nothing takes some hours.
2. Take the run's number and open its summary: it gives the package's size, its SHA-256 and its npm integrity.

   ```bash
   gh run list -R pmnmalo/clang-riscv --workflow build --branch main --limit 1
   ```

3. Download that run's artifact into an empty folder (`<run>`: the number):

   ```bash
   gh run download <run> -R pmnmalo/clang-riscv -n npm-package -D clang-riscv-package
   ```

4. Check that the SHA-256 is the summary's:

   ```bash
   shasum -a 256 clang-riscv-package/silinx-clang-riscv-22.1.0-1.tgz
   ```

5. Sign in to npm, look at what would be sent, then publish it (npm asks for the one-time code). `--tag latest` is needed:
   to npm a version with a hyphen is a pre-release. `--access public`: a scoped package is private unless told.

   ```bash
   npm login
   ```

   ```bash
   npm publish ./clang-riscv-package/silinx-clang-riscv-22.1.0-1.tgz --access public --tag latest --dry-run
   ```

   ```bash
   npm publish ./clang-riscv-package/silinx-clang-riscv-22.1.0-1.tgz --access public --tag latest
   ```

6. Check that what npm serves is that file: this integrity is the summary's.

   ```bash
   npm view @silinx/clang-riscv@22.1.0-1 dist.integrity
   ```

A version published by hand carries no provenance statement (npm signs one only for a package published by a workflow). Once
the package exists, npm's trusted publishing can be set for this repository, as clang-arm has it, for the next versions.

## Licence

LLVM: Apache License v2.0 with LLVM Exceptions (LICENSE). This repository's scripts are under the same licence. YoWASP's
packaging: Apache-2.0 (npm/LICENSE-YoWASP.txt); @yowasp/runtime: ISC. picolibc: BSD-style licences. What else is linked into
the tools is in THIRD-PARTY-NOTICES.
