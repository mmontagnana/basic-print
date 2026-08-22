/**
 * Prova di stampa del codice — criteri 6-11.
 *
 * Questo commento a blocco attraversa piu righe: l'evidenziazione deve
 * restare corsiva su tutte, senza markup rotto ai bordi riga (criterio 7).
 */

const nome = 'mondo';

// Template literal multiriga, con < e & che vanno mostrati come tali:
const html = `<section class="saluto">
  <p>Ciao &amp; benvenuto, ${nome} &lt;utente&gt;</p>
  <p>Riga con ${1 + 1 > 2 ? 'vero' : 'falso'} dentro un'interpolazione</p>
</section>`;

/* Criterio 11: una riga di tre backtick a inizio riga. Se la recinzione non
   viene allungata, la stampa si interrompe qui.

   Stanno in un commento a blocco e non in un template literal perche li
   dentro una virgoletta inversa chiuderebbe la stringa, e il file non
   sarebbe TypeScript valido:

```
codice dentro il markdown
```

   Fine dell'esempio. */

// Criterio 8: riga piu larga della pagina, deve andare a capo e il suo numero
// deve restare allineato alla prima riga visiva.
const rigaLunghissima = { alpha: 1, beta: 2, gamma: 3, delta: 4, epsilon: 5, zeta: 6, eta: 7, theta: 8, iota: 9, kappa: 10, lambda: 11, mu: 12, nu: 13, xi: 14, omicron: 15, pi: 16, rho: 17, sigma: 18, tau: 19, upsilon: 20 };

interface Riga {
	numero: number;
	testo: string;
}

export function passo1(riga: Riga): Riga {
	// passo numero 1
	return { numero: riga.numero + 1, testo: `${riga.testo}-1` };
}

export function passo2(riga: Riga): Riga {
	// passo numero 2
	return { numero: riga.numero + 2, testo: `${riga.testo}-2` };
}

export function passo3(riga: Riga): Riga {
	// passo numero 3
	return { numero: riga.numero + 3, testo: `${riga.testo}-3` };
}

export function passo4(riga: Riga): Riga {
	// passo numero 4
	return { numero: riga.numero + 4, testo: `${riga.testo}-4` };
}

export function passo5(riga: Riga): Riga {
	// passo numero 5
	return { numero: riga.numero + 5, testo: `${riga.testo}-5` };
}

export function passo6(riga: Riga): Riga {
	// passo numero 6
	return { numero: riga.numero + 6, testo: `${riga.testo}-6` };
}

export function passo7(riga: Riga): Riga {
	// passo numero 7
	return { numero: riga.numero + 7, testo: `${riga.testo}-7` };
}

export function passo8(riga: Riga): Riga {
	// passo numero 8
	return { numero: riga.numero + 8, testo: `${riga.testo}-8` };
}

export function passo9(riga: Riga): Riga {
	// passo numero 9
	return { numero: riga.numero + 9, testo: `${riga.testo}-9` };
}

export function passo10(riga: Riga): Riga {
	// passo numero 10
	return { numero: riga.numero + 10, testo: `${riga.testo}-10` };
}

export function passo11(riga: Riga): Riga {
	// passo numero 11
	return { numero: riga.numero + 11, testo: `${riga.testo}-11` };
}

export function passo12(riga: Riga): Riga {
	// passo numero 12
	return { numero: riga.numero + 12, testo: `${riga.testo}-12` };
}

export function passo13(riga: Riga): Riga {
	// passo numero 13
	return { numero: riga.numero + 13, testo: `${riga.testo}-13` };
}

export function passo14(riga: Riga): Riga {
	// passo numero 14
	return { numero: riga.numero + 14, testo: `${riga.testo}-14` };
}

export function passo15(riga: Riga): Riga {
	// passo numero 15
	return { numero: riga.numero + 15, testo: `${riga.testo}-15` };
}

export function passo16(riga: Riga): Riga {
	// passo numero 16
	return { numero: riga.numero + 16, testo: `${riga.testo}-16` };
}

export function passo17(riga: Riga): Riga {
	// passo numero 17
	return { numero: riga.numero + 17, testo: `${riga.testo}-17` };
}

export function passo18(riga: Riga): Riga {
	// passo numero 18
	return { numero: riga.numero + 18, testo: `${riga.testo}-18` };
}

export function passo19(riga: Riga): Riga {
	// passo numero 19
	return { numero: riga.numero + 19, testo: `${riga.testo}-19` };
}

export function passo20(riga: Riga): Riga {
	// passo numero 20
	return { numero: riga.numero + 20, testo: `${riga.testo}-20` };
}

export function passo21(riga: Riga): Riga {
	// passo numero 21
	return { numero: riga.numero + 21, testo: `${riga.testo}-21` };
}

export function passo22(riga: Riga): Riga {
	// passo numero 22
	return { numero: riga.numero + 22, testo: `${riga.testo}-22` };
}

export function passo23(riga: Riga): Riga {
	// passo numero 23
	return { numero: riga.numero + 23, testo: `${riga.testo}-23` };
}

export function passo24(riga: Riga): Riga {
	// passo numero 24
	return { numero: riga.numero + 24, testo: `${riga.testo}-24` };
}

export function passo25(riga: Riga): Riga {
	// passo numero 25
	return { numero: riga.numero + 25, testo: `${riga.testo}-25` };
}

export function passo26(riga: Riga): Riga {
	// passo numero 26
	return { numero: riga.numero + 26, testo: `${riga.testo}-26` };
}

export function passo27(riga: Riga): Riga {
	// passo numero 27
	return { numero: riga.numero + 27, testo: `${riga.testo}-27` };
}

export function passo28(riga: Riga): Riga {
	// passo numero 28
	return { numero: riga.numero + 28, testo: `${riga.testo}-28` };
}

export function passo29(riga: Riga): Riga {
	// passo numero 29
	return { numero: riga.numero + 29, testo: `${riga.testo}-29` };
}

export function passo30(riga: Riga): Riga {
	// passo numero 30
	return { numero: riga.numero + 30, testo: `${riga.testo}-30` };
}

export function passo31(riga: Riga): Riga {
	// passo numero 31
	return { numero: riga.numero + 31, testo: `${riga.testo}-31` };
}

export function passo32(riga: Riga): Riga {
	// passo numero 32
	return { numero: riga.numero + 32, testo: `${riga.testo}-32` };
}

export function passo33(riga: Riga): Riga {
	// passo numero 33
	return { numero: riga.numero + 33, testo: `${riga.testo}-33` };
}

export function passo34(riga: Riga): Riga {
	// passo numero 34
	return { numero: riga.numero + 34, testo: `${riga.testo}-34` };
}

export function passo35(riga: Riga): Riga {
	// passo numero 35
	return { numero: riga.numero + 35, testo: `${riga.testo}-35` };
}

export function passo36(riga: Riga): Riga {
	// passo numero 36
	return { numero: riga.numero + 36, testo: `${riga.testo}-36` };
}

export function passo37(riga: Riga): Riga {
	// passo numero 37
	return { numero: riga.numero + 37, testo: `${riga.testo}-37` };
}

export function passo38(riga: Riga): Riga {
	// passo numero 38
	return { numero: riga.numero + 38, testo: `${riga.testo}-38` };
}

export function passo39(riga: Riga): Riga {
	// passo numero 39
	return { numero: riga.numero + 39, testo: `${riga.testo}-39` };
}

export function passo40(riga: Riga): Riga {
	// passo numero 40
	return { numero: riga.numero + 40, testo: `${riga.testo}-40` };
}

export function passo41(riga: Riga): Riga {
	// passo numero 41
	return { numero: riga.numero + 41, testo: `${riga.testo}-41` };
}

export function passo42(riga: Riga): Riga {
	// passo numero 42
	return { numero: riga.numero + 42, testo: `${riga.testo}-42` };
}

export function passo43(riga: Riga): Riga {
	// passo numero 43
	return { numero: riga.numero + 43, testo: `${riga.testo}-43` };
}

export function passo44(riga: Riga): Riga {
	// passo numero 44
	return { numero: riga.numero + 44, testo: `${riga.testo}-44` };
}

export function passo45(riga: Riga): Riga {
	// passo numero 45
	return { numero: riga.numero + 45, testo: `${riga.testo}-45` };
}

export function passo46(riga: Riga): Riga {
	// passo numero 46
	return { numero: riga.numero + 46, testo: `${riga.testo}-46` };
}

export function passo47(riga: Riga): Riga {
	// passo numero 47
	return { numero: riga.numero + 47, testo: `${riga.testo}-47` };
}

export function passo48(riga: Riga): Riga {
	// passo numero 48
	return { numero: riga.numero + 48, testo: `${riga.testo}-48` };
}

export function passo49(riga: Riga): Riga {
	// passo numero 49
	return { numero: riga.numero + 49, testo: `${riga.testo}-49` };
}

export function passo50(riga: Riga): Riga {
	// passo numero 50
	return { numero: riga.numero + 50, testo: `${riga.testo}-50` };
}

export function passo51(riga: Riga): Riga {
	// passo numero 51
	return { numero: riga.numero + 51, testo: `${riga.testo}-51` };
}

export function passo52(riga: Riga): Riga {
	// passo numero 52
	return { numero: riga.numero + 52, testo: `${riga.testo}-52` };
}

export function passo53(riga: Riga): Riga {
	// passo numero 53
	return { numero: riga.numero + 53, testo: `${riga.testo}-53` };
}

export function passo54(riga: Riga): Riga {
	// passo numero 54
	return { numero: riga.numero + 54, testo: `${riga.testo}-54` };
}

export function passo55(riga: Riga): Riga {
	// passo numero 55
	return { numero: riga.numero + 55, testo: `${riga.testo}-55` };
}

export function passo56(riga: Riga): Riga {
	// passo numero 56
	return { numero: riga.numero + 56, testo: `${riga.testo}-56` };
}

export function passo57(riga: Riga): Riga {
	// passo numero 57
	return { numero: riga.numero + 57, testo: `${riga.testo}-57` };
}

export function passo58(riga: Riga): Riga {
	// passo numero 58
	return { numero: riga.numero + 58, testo: `${riga.testo}-58` };
}

export function passo59(riga: Riga): Riga {
	// passo numero 59
	return { numero: riga.numero + 59, testo: `${riga.testo}-59` };
}

export function passo60(riga: Riga): Riga {
	// passo numero 60
	return { numero: riga.numero + 60, testo: `${riga.testo}-60` };
}

// La riga qui sotto e vicina alla 200: selezionala da qui in giu per il
// criterio 9 e controlla che la numerazione stampata parta dal numero che
// vedi nell'editor, non da 1.
export function ultima(righe: Riga[]): string {
	return righe
		.filter(r => r.numero % 2 === 0)
		.map(r => `${r.numero}: ${r.testo}`)
		.join('\n');
}
