/* The test program all in an ESP32-C3's SRAM: its code by the instruction bus's addresses, its data by the data bus's,
   after the code's own bytes (the same memory) */
ENTRY(_start)
MEMORY {
  IRAM (rx) : ORIGIN = 0x40380000, LENGTH = 128K
  DRAM (rw) : ORIGIN = 0x3FCA0000, LENGTH = 128K
}
PHDRS { code PT_LOAD FLAGS(5); data PT_LOAD FLAGS(6); }
SECTIONS {
  /DISCARD/ : { *(.eh_frame*) *(.comment*) *(.note*) }
  .text : { KEEP(*(.init)) *(.text .text.*) } > IRAM :code
  .data : { *(.rodata .rodata.*) *(.data .data.*) __global_pointer$ = . + 0x800; *(.sdata .sdata.* .srodata .srodata.*) } > DRAM :data
  .bss (NOLOAD) : { *(.sbss .sbss.*) *(.bss .bss.*) *(COMMON) } > DRAM :data
  __heap_start = ALIGN(16);
  __heap_end = ORIGIN(DRAM) + LENGTH(DRAM) - 16K;
  __stack_top = ORIGIN(DRAM) + LENGTH(DRAM);
}
