# Changelog

What changed in each version of @silinx/clang-riscv. Its versions are LLVM's and a build number (`22.1.0-1`). A build of
`main` makes the package with the first version below; README.md says how it is published.

## 22.1.0-1

- The first version: clang and lld (LLVM 22.1.0) in WebAssembly with the RISC-V back end only, and an RV32IMC sysroot, the
  ilp32 ABI (clang's headers, compiler-rt's builtins, picolibc 1.8.12), for an ESP32-C3's C programs in Silinx
  ([pmnmalo/Silinx#9232](https://github.com/pmnmalo/Silinx/issues/9232)).
