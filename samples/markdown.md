# Prova di stampa — criteri 1-5

Testo con accenti italiani: perché, città, così, è già, più, però. Se questi
caratteri appaiono corretti, la dichiarazione del charset funziona (criterio 5).

> Questo è un blockquote "normale". Si utilizza per una citazione, o qualcosa da evidenziare ma non come un callout definito dalle estensioni GitHub.

> [!NOTE]
> Una nota. Deve apparire come riquadro colorato, non come citazione grigia.

> [!TIP]
> Un suggerimento, con del **grassetto** e del `codice inline`.

> [!IMPORTANT]
> Qualcosa di importante.

> [!WARNING]
> Un avvertimento.

> [!CAUTION]
> Cautela. Nessuno di questi cinque riquadri deve essere spezzato da un salto
> pagina (criterio 1).

## Immagine relativa (criterio 2)

![strisce diagonali](images/foo.png)

L'immagine sta in `samples/images/`, il file HTML stampato sta in `/tmp`:
se si vede, il tag `<base>` sta facendo il suo lavoro.

## Blocco di codice dentro il Markdown

```ts
const saluto: string = `ciao ${nome}`;
// il commento deve essere in corsivo, la parola chiave in neretto
```

## Tabella lunga (criterio 3)

| # | Descrizione | Valore |
| - | ----------- | ------ |
| 1 | Riga di prova numero 1, serve a superare il fondo pagina | 137 |
| 2 | Riga di prova numero 2, serve a superare il fondo pagina | 274 |
| 3 | Riga di prova numero 3, serve a superare il fondo pagina | 411 |
| 4 | Riga di prova numero 4, serve a superare il fondo pagina | 548 |
| 5 | Riga di prova numero 5, serve a superare il fondo pagina | 685 |
| 6 | Riga di prova numero 6, serve a superare il fondo pagina | 822 |
| 7 | Riga di prova numero 7, serve a superare il fondo pagina | 959 |
| 8 | Riga di prova numero 8, serve a superare il fondo pagina | 96 |
| 9 | Riga di prova numero 9, serve a superare il fondo pagina | 233 |
| 10 | Riga di prova numero 10, serve a superare il fondo pagina | 370 |
| 11 | Riga di prova numero 11, serve a superare il fondo pagina | 507 |
| 12 | Riga di prova numero 12, serve a superare il fondo pagina | 644 |
| 13 | Riga di prova numero 13, serve a superare il fondo pagina | 781 |
| 14 | Riga di prova numero 14, serve a superare il fondo pagina | 918 |
| 15 | Riga di prova numero 15, serve a superare il fondo pagina | 55 |
| 16 | Riga di prova numero 16, serve a superare il fondo pagina | 192 |
| 17 | Riga di prova numero 17, serve a superare il fondo pagina | 329 |
| 18 | Riga di prova numero 18, serve a superare il fondo pagina | 466 |
| 19 | Riga di prova numero 19, serve a superare il fondo pagina | 603 |
| 20 | Riga di prova numero 20, serve a superare il fondo pagina | 740 |
| 21 | Riga di prova numero 21, serve a superare il fondo pagina | 877 |
| 22 | Riga di prova numero 22, serve a superare il fondo pagina | 14 |
| 23 | Riga di prova numero 23, serve a superare il fondo pagina | 151 |
| 24 | Riga di prova numero 24, serve a superare il fondo pagina | 288 |
| 25 | Riga di prova numero 25, serve a superare il fondo pagina | 425 |
| 26 | Riga di prova numero 26, serve a superare il fondo pagina | 562 |
| 27 | Riga di prova numero 27, serve a superare il fondo pagina | 699 |
| 28 | Riga di prova numero 28, serve a superare il fondo pagina | 836 |
| 29 | Riga di prova numero 29, serve a superare il fondo pagina | 973 |
| 30 | Riga di prova numero 30, serve a superare il fondo pagina | 110 |
| 31 | Riga di prova numero 31, serve a superare il fondo pagina | 247 |
| 32 | Riga di prova numero 32, serve a superare il fondo pagina | 384 |
| 33 | Riga di prova numero 33, serve a superare il fondo pagina | 521 |
| 34 | Riga di prova numero 34, serve a superare il fondo pagina | 658 |
| 35 | Riga di prova numero 35, serve a superare il fondo pagina | 795 |
| 36 | Riga di prova numero 36, serve a superare il fondo pagina | 932 |
| 37 | Riga di prova numero 37, serve a superare il fondo pagina | 69 |
| 38 | Riga di prova numero 38, serve a superare il fondo pagina | 206 |
| 39 | Riga di prova numero 39, serve a superare il fondo pagina | 343 |
| 40 | Riga di prova numero 40, serve a superare il fondo pagina | 480 |
| 41 | Riga di prova numero 41, serve a superare il fondo pagina | 617 |
| 42 | Riga di prova numero 42, serve a superare il fondo pagina | 754 |

La tabella qui sopra deve spezzarsi **tra le righe**, mai a metà di una riga.

## Titolo a ridosso del salto pagina (criterio 4)

Questo titolo non deve restare da solo in fondo a una pagina: deve scendere
alla pagina successiva insieme al paragrafo che lo segue. Se lo vedi isolato,
la regola `break-after: avoid` non sta funzionando.

## Chiusura con una lista

- [x] Un check attivo
- [ ] Un check disattivo

      Box di testo rientrato
- [x] Un check attivo con un testo lungo, che deve andare su almeno due righe
      per verificare come viene allineato il testo dopo la prima riga: deve essere indentato, e il check sporgente.
