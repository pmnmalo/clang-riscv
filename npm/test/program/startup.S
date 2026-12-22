/* The test program's startup: the global and stack pointers, the trap vector (a CSR: Zicsr), fence.i (Zifencei), main */
  .section .init, "ax"
  .global _start
_start:
  .option push
  .option norelax
  la gp, __global_pointer$
  .option pop
  la sp, __stack_top
  la t0, trap
  csrw mtvec, t0
  fence.i
  call main
1:
  wfi
  j 1b
  .balign 4
trap:
  j trap
