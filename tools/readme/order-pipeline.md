# Order pipeline

How an order travels from the shop to the warehouse, and what each step
promises. Read this before touching `orders/` or the nightly jobs.

> [!IMPORTANT]
> An order is never deleted. A cancelled order keeps its row, with
> `status = cancelled` and the reason, so that invoices stay traceable.

## Steps

```mermaid
flowchart LR
    A[Checkout] --> B{Paid?}
    B -- yes --> C[Reserve stock]
    B -- no --> D[Reminder after 24 h]
    D --> B
    C --> E[Pick and pack]
    E --> F[Ship]
    F --> G[(Archive)]
```

| Step | Owner | Target time |
| --- | --- | ---: |
| Reserve stock | Warehouse service | 2 s |
| Pick and pack | Warehouse staff | 4 h |
| Ship | Carrier | 48 h |

## Delivery estimate

The date shown at checkout adds the slowest step's time to a margin that
grows with the distance $d$, in kilometres:

$$
t = t_{\text{pack}} + t_{\text{ship}} + \left\lceil \frac{d}{400} \right\rceil \cdot 24\,\text{h}
$$

> [!WARNING]
> Public holidays are not counted yet: around Christmas the estimate is
> optimistic by up to two days.
