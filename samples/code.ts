/**
 * Test printout for code — criteria 6-11.
 *
 * This block comment runs across several lines: the highlighting must stay
 * italic on all of them, with no broken markup at line ends (criterion 7).
 */

const name = 'world';

// A template literal across lines, with < and & to be shown as they are:
const html = `<section class="greeting">
  <p>Hello &amp; welcome, ${name} &lt;user&gt;</p>
  <p>A line with ${1 + 1 > 2 ? 'true' : 'false'} inside an interpolation</p>
</section>`;

/* Criterion 11: a line of three backticks at the start of a line. If the
   fence is not lengthened, the printout stops here.

   They sit in a block comment and not in a template literal because in
   there a backtick would close the string, and the file would not be
   valid TypeScript:

```
code inside the markdown
```

   End of the example. */

// Criterion 8: a line wider than the page must wrap, and its number must stay
// level with its first visual row.
const veryLongLine = { alpha: 1, beta: 2, gamma: 3, delta: 4, epsilon: 5, zeta: 6, eta: 7, theta: 8, iota: 9, kappa: 10, lambda: 11, mu: 12, nu: 13, xi: 14, omicron: 15, pi: 16, rho: 17, sigma: 18, tau: 19, upsilon: 20 };

interface Line {
	number: number;
	text: string;
}

export function step1(line: Line): Line {
	// step number 1
	return { number: line.number + 1, text: `${line.text}-1` };
}

export function step2(line: Line): Line {
	// step number 2
	return { number: line.number + 2, text: `${line.text}-2` };
}

export function step3(line: Line): Line {
	// step number 3
	return { number: line.number + 3, text: `${line.text}-3` };
}

export function step4(line: Line): Line {
	// step number 4
	return { number: line.number + 4, text: `${line.text}-4` };
}

export function step5(line: Line): Line {
	// step number 5
	return { number: line.number + 5, text: `${line.text}-5` };
}

export function step6(line: Line): Line {
	// step number 6
	return { number: line.number + 6, text: `${line.text}-6` };
}

export function step7(line: Line): Line {
	// step number 7
	return { number: line.number + 7, text: `${line.text}-7` };
}

export function step8(line: Line): Line {
	// step number 8
	return { number: line.number + 8, text: `${line.text}-8` };
}

export function step9(line: Line): Line {
	// step number 9
	return { number: line.number + 9, text: `${line.text}-9` };
}

export function step10(line: Line): Line {
	// step number 10
	return { number: line.number + 10, text: `${line.text}-10` };
}

export function step11(line: Line): Line {
	// step number 11
	return { number: line.number + 11, text: `${line.text}-11` };
}

export function step12(line: Line): Line {
	// step number 12
	return { number: line.number + 12, text: `${line.text}-12` };
}

export function step13(line: Line): Line {
	// step number 13
	return { number: line.number + 13, text: `${line.text}-13` };
}

export function step14(line: Line): Line {
	// step number 14
	return { number: line.number + 14, text: `${line.text}-14` };
}

export function step15(line: Line): Line {
	// step number 15
	return { number: line.number + 15, text: `${line.text}-15` };
}

export function step16(line: Line): Line {
	// step number 16
	return { number: line.number + 16, text: `${line.text}-16` };
}

export function step17(line: Line): Line {
	// step number 17
	return { number: line.number + 17, text: `${line.text}-17` };
}

export function step18(line: Line): Line {
	// step number 18
	return { number: line.number + 18, text: `${line.text}-18` };
}

export function step19(line: Line): Line {
	// step number 19
	return { number: line.number + 19, text: `${line.text}-19` };
}

export function step20(line: Line): Line {
	// step number 20
	return { number: line.number + 20, text: `${line.text}-20` };
}

export function step21(line: Line): Line {
	// step number 21
	return { number: line.number + 21, text: `${line.text}-21` };
}

export function step22(line: Line): Line {
	// step number 22
	return { number: line.number + 22, text: `${line.text}-22` };
}

export function step23(line: Line): Line {
	// step number 23
	return { number: line.number + 23, text: `${line.text}-23` };
}

export function step24(line: Line): Line {
	// step number 24
	return { number: line.number + 24, text: `${line.text}-24` };
}

export function step25(line: Line): Line {
	// step number 25
	return { number: line.number + 25, text: `${line.text}-25` };
}

export function step26(line: Line): Line {
	// step number 26
	return { number: line.number + 26, text: `${line.text}-26` };
}

export function step27(line: Line): Line {
	// step number 27
	return { number: line.number + 27, text: `${line.text}-27` };
}

export function step28(line: Line): Line {
	// step number 28
	return { number: line.number + 28, text: `${line.text}-28` };
}

export function step29(line: Line): Line {
	// step number 29
	return { number: line.number + 29, text: `${line.text}-29` };
}

export function step30(line: Line): Line {
	// step number 30
	return { number: line.number + 30, text: `${line.text}-30` };
}

export function step31(line: Line): Line {
	// step number 31
	return { number: line.number + 31, text: `${line.text}-31` };
}

export function step32(line: Line): Line {
	// step number 32
	return { number: line.number + 32, text: `${line.text}-32` };
}

export function step33(line: Line): Line {
	// step number 33
	return { number: line.number + 33, text: `${line.text}-33` };
}

export function step34(line: Line): Line {
	// step number 34
	return { number: line.number + 34, text: `${line.text}-34` };
}

export function step35(line: Line): Line {
	// step number 35
	return { number: line.number + 35, text: `${line.text}-35` };
}

export function step36(line: Line): Line {
	// step number 36
	return { number: line.number + 36, text: `${line.text}-36` };
}

export function step37(line: Line): Line {
	// step number 37
	return { number: line.number + 37, text: `${line.text}-37` };
}

export function step38(line: Line): Line {
	// step number 38
	return { number: line.number + 38, text: `${line.text}-38` };
}

export function step39(line: Line): Line {
	// step number 39
	return { number: line.number + 39, text: `${line.text}-39` };
}

export function step40(line: Line): Line {
	// step number 40
	return { number: line.number + 40, text: `${line.text}-40` };
}

export function step41(line: Line): Line {
	// step number 41
	return { number: line.number + 41, text: `${line.text}-41` };
}

export function step42(line: Line): Line {
	// step number 42
	return { number: line.number + 42, text: `${line.text}-42` };
}

export function step43(line: Line): Line {
	// step number 43
	return { number: line.number + 43, text: `${line.text}-43` };
}

export function step44(line: Line): Line {
	// step number 44
	return { number: line.number + 44, text: `${line.text}-44` };
}

export function step45(line: Line): Line {
	// step number 45
	return { number: line.number + 45, text: `${line.text}-45` };
}

export function step46(line: Line): Line {
	// step number 46
	return { number: line.number + 46, text: `${line.text}-46` };
}

export function step47(line: Line): Line {
	// step number 47
	return { number: line.number + 47, text: `${line.text}-47` };
}

export function step48(line: Line): Line {
	// step number 48
	return { number: line.number + 48, text: `${line.text}-48` };
}

export function step49(line: Line): Line {
	// step number 49
	return { number: line.number + 49, text: `${line.text}-49` };
}

export function step50(line: Line): Line {
	// step number 50
	return { number: line.number + 50, text: `${line.text}-50` };
}

export function step51(line: Line): Line {
	// step number 51
	return { number: line.number + 51, text: `${line.text}-51` };
}

export function step52(line: Line): Line {
	// step number 52
	return { number: line.number + 52, text: `${line.text}-52` };
}

export function step53(line: Line): Line {
	// step number 53
	return { number: line.number + 53, text: `${line.text}-53` };
}

export function step54(line: Line): Line {
	// step number 54
	return { number: line.number + 54, text: `${line.text}-54` };
}

export function step55(line: Line): Line {
	// step number 55
	return { number: line.number + 55, text: `${line.text}-55` };
}

export function step56(line: Line): Line {
	// step number 56
	return { number: line.number + 56, text: `${line.text}-56` };
}

export function step57(line: Line): Line {
	// step number 57
	return { number: line.number + 57, text: `${line.text}-57` };
}

export function step58(line: Line): Line {
	// step number 58
	return { number: line.number + 58, text: `${line.text}-58` };
}

export function step59(line: Line): Line {
	// step number 59
	return { number: line.number + 59, text: `${line.text}-59` };
}

export function step60(line: Line): Line {
	// step number 60
	return { number: line.number + 60, text: `${line.text}-60` };
}

// Criterion 9: select from here down, past line 300, and check that the
// printed numbering starts from the number the editor shows, not from 1.
export function last(lines: Line[]): string {
	return lines
		.filter(r => r.number % 2 === 0)
		.map(r => `${r.number}: ${r.text}`)
		.join('\n');
}
