// The package's test, in Node: npm/test/program (an RV32IMC bare-metal program at an ESP32-C3's addresses) compiled and
// linked in WebAssembly with picolibc and compiler-rt, with no message; its ELF read back by llvm-readobj: a RISC-V's of 32
// bits, compressed, soft float, what it calls linked; every library's objects for RV32IMC and nothing more (no atomic nor
// floating-point instruction, which an ESP32-C3 would trap on); picolibc's headers found by the driver on its own, with
// either way of writing the architecture; an error of the program's said with its line. It runs no program: the ELF is
// written to <out> when given, for an emulator.
//   node test/test.mjs [<the package's folder> [<out>]]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = path.resolve(process.argv[2] || '.');
const { runClang, commands, version } = await import(pathToFileURL(path.join(dir, 'gen/bundle.js')).href);
const FLAGS = ['--target=riscv32-unknown-none-elf', '-march=rv32imc_zicsr_zifencei', '-mabi=ilp32', '-O2', '-g', '-Wall', '-ffreestanding'];
const LIB = '/usr/riscv32-unknown-none-elf/lib';
const files = Object.fromEntries(['startup.S', 'main.c', 'link.ld'].map((f) => [f, fs.readFileSync(new URL(`program/${f}`, import.meta.url), 'utf8')]));
const t0 = Date.now();
let out = '';
const text = (b) => { if (b) out += new TextDecoder().decode(b); };
// (a step that fails says the tool's messages)
const step = async (what, run) => {
  try { return await run(); } catch (e) { console.error(`${what}: exit ${e.code ?? e}\n${out}`); process.exit(1); }
};
const readobj = async (args, tree = {}) => {
  let txt = '';
  await commands.readobj(args, tree, { stdout: (b) => { if (b) txt += new TextDecoder().decode(b); } });
  return txt;
};
let tree = await step('clang startup.S', () => runClang(['clang', ...FLAGS, '-c', 'startup.S', '-o', 'startup.o'], files, { stderr: text }));
tree = await step('clang main.c', () => runClang(['clang', ...FLAGS, '-c', 'main.c', '-o', 'main.o'], tree, { stderr: text }));
tree = await step('ld.lld', () => commands['ld.lld'](['-T', 'link.ld', 'startup.o', 'main.o', `-L${LIB}`, '--start-group', '-lc', '-lm', '-lclang_rt.builtins', '--end-group', '-o', 'prog.elf'], tree, { stderr: text }));
assert.equal(out, '', 'no message');
if (process.argv[3]) fs.writeFileSync(process.argv[3], tree['prog.elf']);

const elf = await readobj(['--file-headers', '--symbols', 'prog.elf'], tree);
assert.match(elf, /Format: elf32-littleriscv/);
assert.match(elf, /Machine: EM_RISCV/);
assert.match(elf, /Entry: 0x40380000\b/);
assert.match(elf, /EF_RISCV_RVC/, 'compressed instructions');
assert.doesNotMatch(elf, /EF_RISCV_FLOAT_ABI_(SINGLE|DOUBLE|QUAD)|EF_RISCV_RVE/, 'the ilp32 ABI');
for (const sym of ['_start', 'main', 'memcpy', 'strlen', 'snprintf', 'sscanf', 'malloc', 'setjmp', 'longjmp', 'expf', 'sqrtf', '__mulsf3', '__udivdi3']) assert.match(elf, new RegExp(`Name: ${sym} `), sym);
// (the M extension's own multiplication and division, no function in their place)
for (const sym of ['__mulsi3', '__udivsi3', '__divsi3']) assert.doesNotMatch(elf, new RegExp(`Name: ${sym} `), sym);

for (const a of ['libc.a', 'libm.a', 'libclang_rt.builtins.a']) {
  const archs = new Set([...(await readobj(['--arch-specific', `${LIB}/${a}`])).matchAll(/Value: (rv\w+)/g)].map((m) => m[1]));
  assert.ok(archs.size > 0, `${a}: its objects say their architecture`);
  for (const arch of archs) assert.match(arch, /^rv32i\d+p\d+_m\d+p\d+_c\d+p\d+(_z(icsr|ifencei|mmul|ca)\d+p\d+)*$/, `${a}: ${arch}`);
}

// (with -march=rv32imc alone the driver looks in a multilib's folder first; the headers are found all the same)
for (const march of ['rv32imc', 'rv32imc_zicsr_zifencei']) {
  const t = await step(`clang -march=${march}`, () => runClang(['clang', '--target=riscv32-unknown-none-elf', `-march=${march}`, '-mabi=ilp32', '-Wall', '-c', 'main.c', '-o', 'x.o'], { 'main.c': files['main.c'] }, { stderr: text }));
  assert.ok(t['x.o'] instanceof Uint8Array && t['x.o'].length > 0, march);
}
// (a header with __has_include last: its output closed with no error, patches/llvm-wasi-close-errno.patch)
await step('clang has.c', () => runClang(['clang', ...FLAGS, '-c', 'has.c', '-o', 'x.o'], { 'has.c': '#if __has_include(<no_such_header.h>)\n#endif\nint g(int a) { return a + 1; }\n' }, { stderr: text }));
assert.equal(out, '', 'no message');

let failed;
try { await runClang(['clang', ...FLAGS, '-c', 'bad.c', '-o', 'x.o'], { 'bad.c': 'int f(void) {\n  return x;\n}\n' }, { stderr: text }); } catch (e) { failed = e; }
assert.equal(failed?.code, 1, 'an error of the program ends with 1');
assert.match(out, /bad\.c:2:10: error: use of undeclared identifier 'x'/);
console.log(`@silinx/clang-riscv ${version}: an RV32IMC program compiled, linked and read back, its libraries for RV32IMC alone, in ${Date.now() - t0} ms`);
