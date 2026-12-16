# Test printout — Mermaid diagrams

A yardstick for diagrams: print this file and compare it with VS Code's
Markdown preview. The diagrams must be drawn as in the preview. With
`basicprint.colors` set to `github` the colours are Mermaid's own light ones;
with `editor` they are the light theme's, as in the preview when the editor
shows a light theme. No diagram may be split by a page break, nor show its
source in place of the drawing, but the last, which is wrong on purpose.

There are many diagrams on purpose: were two given the same name, one would be
drawn over the other and leave its own place empty.

> [!NOTE]
> Some of the diagrams below come from the examples in the playground of
> [Pele](https://pele.run/), the Mermaid renderer made for Obsidian.

## Flowchart with a subgraph

The "classic" look: no shadows, square corners. The "Backend" title has some
room above and below, and the accented labels (déjà vu, naïve) come out right.

```mermaid
flowchart TD
    A[Request] --> B{Valid?}
    B -- Yes, déjà vu --> C[Process]
    B -- No, naïve and incomplete --> D[Reject]
    subgraph Backend
      C --> E[(Database)]
    end
```

## Sequence

```mermaid
sequenceDiagram
    participant A as Alice
    participant B as Bob
    A->>B: Hi Bob, shall we print?
    B-->>A: Yes, but the preview first
    A->>B: Done, it is the same
    Note over A,B: Solid and dashed arrows stay distinct
```

## Classes

```mermaid
classDiagram
    class Document {
      +String title
      +Date created
      +print()
    }
    class Markdown {
      +render()
    }
    class Csv {
      +String separator
    }
    Document <|-- Markdown
    Document <|-- Csv
```

## States

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Review
    Review --> Draft: to be fixed
    Review --> Published
    Published --> [*]
```

## Entities and relationships

```mermaid
erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ LINE : contains
    PRODUCT ||--o{ LINE : "appears in"
```

## Pie

```mermaid
pie title Languages of the project
    "TypeScript" : 60
    "CSS" : 30
    "JavaScript" : 10
```

## Gantt

```mermaid
gantt
    title Release
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    tickInterval 1day
    todayMarker off
    section Development
    Mermaid 12        :done, m1, 2026-11-10, 2d
    Test printout     :active, m2, after m1, 1d
    section Release
    .vsix package     :m3, after m2, 1d
```

## The `::: mermaid` syntax

The other syntax VS Code's preview accepts: it must print drawn, as the others
do.

::: mermaid
flowchart LR
    Source --> Preview
    Source --> Printout
:::

## A diagram wider than the page

It must shrink to the width of the paper, without running past the right
margin.

```mermaid
flowchart LR
    A[Opening the file] --> B[Reading the Markdown] --> C[VS Code's render] --> D[Rewriting the diagrams] --> E[HTML page] --> F[Browser] --> G[Drawing the diagrams] --> H[Print dialog]
```

## A diagram taller than the page

It must shrink to fit on one page, without being cut by a page break. If the
heading, the paragraph and the diagram do not fit on a page together, the
diagram moves whole to the next one.

```mermaid
flowchart TD
    P1[Step 1] --> P2[Step 2] --> P3[Step 3] --> P4[Step 4] --> P5[Step 5]
    P5 --> P6[Step 6] --> P7[Step 7] --> P8[Step 8] --> P9[Step 9] --> P10[Step 10]
    P10 --> P11[Step 11] --> P12[Step 12] --> P13[Step 13] --> P14[Step 14] --> P15[Step 15]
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

It asks for the `neutral` theme in its front matter, and must get it: greys,
even with `basicprint.colors` set to `editor`.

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

## A wrong diagram

Mermaid cannot read it: it must print as its source, in the code font, with no
error drawing left at the end of the page.

```mermaid
flowchart TD
    A --> B -->
    (((
```
