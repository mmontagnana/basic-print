# Test printout — criteria 1-5

Accented text, in Italian and more: perché, città, così, è già, più, però,
déjà vu, naïve, Zürich, São Paulo, Київ. If these characters come out right,
the charset declaration works (criterion 5).

> This is a "plain" blockquote. It is for a quotation, or something to set apart that is not one of GitHub's callouts.

> [!NOTE]
> A note. It must print as a coloured box, not as a grey quotation.

> [!TIP]
> A tip, with some **bold** and some `inline code`.

> [!IMPORTANT]
> Something important.

> [!WARNING]
> A warning.

> [!CAUTION]
> Caution. None of these five boxes may be split by a page break
> (criterion 1).

## A relative image (criterion 2)

![diagonal stripes](images/foo.png)

The image is in `samples/images/`, the printed HTML file in the temp
directory: if it shows, the `<base>` tag is doing its job.

<div class="page-break"></div>

## Page break

A `<div class="page-break"></div>` on a line of its own: this section must
start on a new page.

## A code block in the Markdown

```ts
const greeting: string = `hello ${name}`;
// the comment must be in italics, the keyword in bold
```

## A long table (criterion 3)

| # | Description | Value |
| - | ----------- | ------ |
| 1 | Test row number 1, there to run past the foot of the page | 137 |
| 2 | Test row number 2, there to run past the foot of the page | 274 |
| 3 | Test row number 3, there to run past the foot of the page | 411 |
| 4 | Test row number 4, there to run past the foot of the page | 548 |
| 5 | Test row number 5, there to run past the foot of the page | 685 |
| 6 | Test row number 6, there to run past the foot of the page | 822 |
| 7 | Test row number 7, there to run past the foot of the page | 959 |
| 8 | Test row number 8, there to run past the foot of the page | 96 |
| 9 | Test row number 9, there to run past the foot of the page | 233 |
| 10 | Test row number 10, there to run past the foot of the page | 370 |
| 11 | Test row number 11, there to run past the foot of the page | 507 |
| 12 | Test row number 12, there to run past the foot of the page | 644 |
| 13 | Test row number 13, there to run past the foot of the page | 781 |
| 14 | Test row number 14, there to run past the foot of the page | 918 |
| 15 | Test row number 15, there to run past the foot of the page | 55 |
| 16 | Test row number 16, there to run past the foot of the page | 192 |
| 17 | Test row number 17, there to run past the foot of the page | 329 |
| 18 | Test row number 18, there to run past the foot of the page | 466 |
| 19 | Test row number 19, there to run past the foot of the page | 603 |
| 20 | Test row number 20, there to run past the foot of the page | 740 |
| 21 | Test row number 21, there to run past the foot of the page | 877 |
| 22 | Test row number 22, there to run past the foot of the page | 14 |
| 23 | Test row number 23, there to run past the foot of the page | 151 |
| 24 | Test row number 24, there to run past the foot of the page | 288 |
| 25 | Test row number 25, there to run past the foot of the page | 425 |
| 26 | Test row number 26, there to run past the foot of the page | 562 |
| 27 | Test row number 27, there to run past the foot of the page | 699 |
| 28 | Test row number 28, there to run past the foot of the page | 836 |
| 29 | Test row number 29, there to run past the foot of the page | 973 |
| 30 | Test row number 30, there to run past the foot of the page | 110 |
| 31 | Test row number 31, there to run past the foot of the page | 247 |
| 32 | Test row number 32, there to run past the foot of the page | 384 |
| 33 | Test row number 33, there to run past the foot of the page | 521 |
| 34 | Test row number 34, there to run past the foot of the page | 658 |
| 35 | Test row number 35, there to run past the foot of the page | 795 |
| 36 | Test row number 36, there to run past the foot of the page | 932 |
| 37 | Test row number 37, there to run past the foot of the page | 69 |
| 38 | Test row number 38, there to run past the foot of the page | 206 |
| 39 | Test row number 39, there to run past the foot of the page | 343 |
| 40 | Test row number 40, there to run past the foot of the page | 480 |
| 41 | Test row number 41, there to run past the foot of the page | 617 |
| 42 | Test row number 42, there to run past the foot of the page | 754 |
| 43 | Test row number 43, there to run past the foot of the page | 603 |
| 44 | Test row number 44, there to run past the foot of the page | 740 |
| 45 | Test row number 45, there to run past the foot of the page | 877 |
| 46 | Test row number 46, there to run past the foot of the page | 14 |
| 47 | Test row number 47, there to run past the foot of the page | 151 |
| 48 | Test row number 48, there to run past the foot of the page | 288 |
| 49 | Test row number 49, there to run past the foot of the page | 425 |
| 50 | Test row number 50, there to run past the foot of the page | 836 |
| 51 | Test row number 51, there to run past the foot of the page | 96 |
| 52 | Test row number 52, there to run past the foot of the page | 233 |

The table above must break **between rows**, never halfway through one.

## A heading just before a page break (criterion 4)

This heading must not be left alone at the foot of a page: it must move to the
next page with the paragraph after it. If you see it on its own, the
`break-after: avoid` rule is not working.

## Closing with a list

- [x] A ticked box
- [ ] An empty box

      Indented text box
- [x] A ticked box with a long text, which must run to two lines at least, to
      check how the text after the first line is aligned: it must be indented, and the box must hang out.
