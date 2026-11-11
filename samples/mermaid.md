# Prova di stampa — diagrammi Mermaid

Metro di paragone per i diagrammi: si stampa questo file e lo si confronta con
l'anteprima Markdown di VS Code. I diagrammi devono avere lo stesso disegno
dell'anteprima, a parte i colori: in anteprima seguono il tema dell'editor, su
carta sono quelli chiari di Mermaid. Nessun diagramma deve essere spezzato da un
salto pagina, né mostrare il proprio sorgente al posto del disegno.

I diagrammi sono tanti di proposito: se due ricevessero lo stesso nome, uno
verrebbe disegnato sopra l'altro e lascerebbe vuoto il proprio spazio.

## Flowchart con un riquadro

Aspetto "classico": nessuna ombra, angoli vivi. Il titolo "Backend" ha un po'
d'aria sopra e sotto, e le etichette accentate (Sì, perché) sono corrette.

```mermaid
flowchart TD
    A[Richiesta] --> B{Valida?}
    B -- Sì --> C[Elabora]
    B -- No, perché incompleta --> D[Rifiuta]
    subgraph Backend
      C --> E[(Database)]
    end
```

## Sequence

```mermaid
sequenceDiagram
    participant A as Alice
    participant B as Bob
    A->>B: Ciao Bob, stampiamo?
    B-->>A: Sì, ma prima l'anteprima
    A->>B: Fatto, è identica
    Note over A,B: Le frecce piene e tratteggiate restano distinte
```

## Classi

```mermaid
classDiagram
    class Documento {
      +String titolo
      +Date creato
      +stampa()
    }
    class Markdown {
      +render()
    }
    class Csv {
      +String separatore
    }
    Documento <|-- Markdown
    Documento <|-- Csv
```

## Stati

```mermaid
stateDiagram-v2
    [*] --> Bozza
    Bozza --> Revisione
    Revisione --> Bozza: da correggere
    Revisione --> Pubblicato
    Pubblicato --> [*]
```

## Entità e relazioni

```mermaid
erDiagram
    CLIENTE ||--o{ ORDINE : effettua
    ORDINE ||--|{ RIGA : contiene
    PRODOTTO ||--o{ RIGA : "compare in"
```

## Torta

```mermaid
pie title Linguaggi del progetto
    "TypeScript" : 60
    "CSS" : 30
    "JavaScript" : 10
```

## Gantt

```mermaid
gantt
    title Rilascio
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    tickInterval 1day
    todayMarker off
    section Sviluppo
    Mermaid 12        :done, m1, 2026-11-10, 2d
    Prova di stampa   :active, m2, after m1, 1d
    section Uscita
    Pacchetto .vsix   :m3, after m2, 1d
```

## La sintassi `::: mermaid`

L'altra sintassi che l'anteprima di VS Code accetta: deve stamparsi disegnata
come le altre.

::: mermaid
flowchart LR
    Sorgente --> Anteprima
    Sorgente --> Stampa
:::

## Diagramma più largo della pagina

Deve rimpicciolirsi fino alla larghezza del foglio, senza uscire dal margine
destro.

```mermaid
flowchart LR
    A[Apertura del file] --> B[Lettura del Markdown] --> C[Render di VS Code] --> D[Riscrittura dei diagrammi] --> E[Pagina HTML] --> F[Browser] --> G[Disegno dei diagrammi] --> H[Finestra di stampa]
```

## Diagramma più alto della pagina

Deve rimpicciolirsi fino a stare in una pagina sola, senza essere tagliato da
un salto pagina. Se titolo, paragrafo e diagramma non entrano insieme in una
pagina, il diagramma passa intero alla successiva.

```mermaid
flowchart TD
    P1[Passo 1] --> P2[Passo 2] --> P3[Passo 3] --> P4[Passo 4] --> P5[Passo 5]
    P5 --> P6[Passo 6] --> P7[Passo 7] --> P8[Passo 8] --> P9[Passo 9] --> P10[Passo 10]
    P10 --> P11[Passo 11] --> P12[Passo 12] --> P13[Passo 13] --> P14[Passo 14] --> P15[Passo 15]
```
