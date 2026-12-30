# Changelog

What changed in each version of @silinx/clang-riscv. Its versions are LLVM's and a build number (`23.1.8-1`). A build of
`main` makes the package with the first version below; README.md says how it is published.

## 23.1.8-1

- **LLVM 23.1.8** ([pmnmalo/Silinx#11271](https://github.com/pmnmalo/Silinx/issues/11271)), 22.1.0 before: from LLVM's own
  source, with YoWASP's WASI patch ported to it (`patches/llvm-wasi.patch`, which says what is Silinx's in it), as YoWASP has
  no LLVM 23. picolibc (1.8.12) and wasi-sdk (29) are the same.
- An error's message has no color codes, as before: LLVM 23 would colour it, taking the WebAssembly host's streams for a
  terminal.

## 22.1.0-1

- The first version: clang and lld (LLVM 22.1.0) in WebAssembly with the RISC-V back end only, and an RV32IMC sysroot, the
  ilp32 ABI (clang's headers, compiler-rt's builtins, picolibc 1.8.12), for an ESP32-C3's C programs in Silinx
  ([pmnmalo/Silinx#9232](https://github.com/pmnmalo/Silinx/issues/9232)).
