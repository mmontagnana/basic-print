# Prova di stampa — diagrammi Mermaid

Metro di paragone per i diagrammi: si stampa questo file e lo si confronta con
l'anteprima Markdown di VS Code. I diagrammi devono avere lo stesso disegno
dell'anteprima. Con `basicprint.colors` a `github` i colori sono quelli chiari di
Mermaid; con `editor` sono quelli del tema chiaro, come in anteprima quando
l'editor usa il tema chiaro. Nessun diagramma deve essere spezzato da un salto
pagina, né mostrare il proprio sorgente al posto del disegno, tranne l'ultimo,
che è sbagliato apposta.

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

## C4

```mermaid
C4Component
    title Component diagram for Internet Banking System - API Application

    Container(spa, "Single Page Application", "javascript and angular", "Provides all the internet banking functionality to customers via their web browser.")
    Container(ma, "Mobile App", "Xamarin", "Provides a limited subset to the internet banking functionality to customers via their mobile device.")
    ContainerDb(db, "Database", "Relational Database Schema", "Stores user registration information, hashed authentication credentials, access logs, etc.")
    System_Ext(mbs, "Mainframe Banking System", "Stores all of the core banking information about customers, accounts, transactions, etc.")

    Container_Boundary(api, "API Application") {
        Component(sign, "Sign In Controller", "MVC Rest Controller", "Allows users to sign in to the internet banking system")
        Component(accounts, "Accounts Summary Controller", "MVC Rest Controller", "Provides customers with a summary of their bank accounts")
        Component(security, "Security Component", "Spring Bean", "Provides functionality related to singing in, changing passwords, etc.")
        Component(mbsfacade, "Mainframe Banking System Facade", "Spring Bean", "A facade onto the mainframe banking system.")

        Rel(sign, security, "Uses")
        Rel(accounts, mbsfacade, "Uses")
        Rel(security, db, "Read & write to", "JDBC")
        Rel(mbsfacade, mbs, "Uses", "XML/HTTPS")
    }

    Rel_Back(spa, sign, "Uses", "JSON/HTTPS")
    Rel(spa, accounts, "Uses", "JSON/HTTPS")

    Rel(ma, sign, "Uses", "JSON/HTTPS")
    Rel(ma, accounts, "Uses", "JSON/HTTPS")

    UpdateRelStyle(spa, sign, $offsetY="-40")
    UpdateRelStyle(spa, accounts, $offsetX="40", $offsetY="40")

    UpdateRelStyle(ma, sign, $offsetX="-90", $offsetY="40")
    UpdateRelStyle(ma, accounts, $offsetY="-40")

        UpdateRelStyle(sign, security, $offsetX="-160", $offsetY="10")
        UpdateRelStyle(accounts, mbsfacade, $offsetX="140", $offsetY="10")
        UpdateRelStyle(security, db, $offsetY="-40")
        UpdateRelStyle(mbsfacade, mbs, $offsetY="-40")
```

## Git graph

Chiede il tema `neutral` nel proprio front matter, e deve averlo: grigi, anche
con `basicprint.colors` a `editor`.

```mermaid
---
config:
    logLevel: 'debug'
    theme: 'neutral'
---
gitGraph
    commit
    branch hotfix
    checkout hotfix
    commit
    branch develop
    checkout develop
    commit id:"ash" tag:"abc"
    branch featureB
    checkout featureB
    commit type:HIGHLIGHT
    checkout main
    checkout hotfix
    commit type:NORMAL
    checkout develop
    commit type:REVERSE
    checkout featureB
    commit
    checkout main
    merge hotfix
    checkout featureB
    commit
    checkout develop
    branch featureA
    commit
    checkout develop
    merge hotfix
    checkout featureA
    commit
    checkout featureB
    commit
    checkout develop
    merge featureA
    branch release
    checkout release
    commit
    checkout main
    commit
    checkout release
    merge main
    checkout develop
    merge release
```

## Mindmap

```mermaid
mindmap
    root((Hawaiʻi))
        History
            Old legends
            ::icon(fa fa-book)
            Voyaging
                Polynesian navigators who sailed by the stars
        Nature
            Mountains<br/>and volcanoes
            Ocean life
                Reef
                    Sea turtles
                    Monk seals
                    Parrotfish
        Culture
            Hula and lei
            ʻUkulele
```
## Sankey

```mermaid
---
config:
    sankey:
        showValues: false
        nodeWidth: 15
        nodePadding: 20
---
sankey

Electricity grid,Heating and cooling - homes,113.726
Electricity grid,Industry,342.165
Electricity grid,Losses,56.691
```

## Diagramma sbagliato

Mermaid non lo sa leggere: deve stamparsi come sorgente, in carattere da codice,
senza lasciare disegni d'errore in fondo alla pagina.

```mermaid
flowchart TD
    A --> B -->
    (((
```
