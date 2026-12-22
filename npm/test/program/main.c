/* The package's test program: what an RV32IMC with no floating-point unit takes from picolibc and compiler-rt (a structure
   copied, a string's length, a 64-bit division, soft float, the mathematics library, snprintf, sscanf, malloc, setjmp).
   `done` is 1 at the end with every result right, 2 with one wrong: an emulator or a board that runs it reads it. */
#include <math.h>
#include <setjmp.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct text { char t[256]; };
struct text name = { "Silinx" };
volatile uint64_t big = 12345678901234ull;
volatile uint32_t by = 1000u;
volatile float two = 2.0f;
volatile uint32_t done;
char line[48];
static jmp_buf back;

int main(void) {
  struct text copy;
  int a = 0, b = 0, ok = 1;
  memcpy(&copy, &name, sizeof copy);
  ok &= strlen(copy.t) == 6;
  ok &= big / by == 12345678901ull;
  ok &= (int) (sqrtf(two) * 1000.0f) == 1414 && (int) (expf(two) * 100.0f) == 738;
  snprintf(line, sizeof line, "%d %s %lu", -5, copy.t, (unsigned long) (by * 3u));
  ok &= strcmp(line, "-5 Silinx 3000") == 0;
  ok &= sscanf("12 -7", "%d %d", &a, &b) == 2 && a == 12 && b == -7;
  char *p = malloc(16);
  ok &= p != NULL;
  free(p);
  if (setjmp(back) == 0) longjmp(back, 1);
  done = ok ? 1u : 2u;
  return 0;
}
