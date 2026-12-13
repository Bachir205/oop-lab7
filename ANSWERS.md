## Step 1

(a) `User`. It is an actor (someone outside the program).

(b) 3, 5, 7

(c) `withdraw(5000)` (2) and `deposit(5000)` (4).

(d) Because `transfer` does not exist at the start; it is created during the scenario by message 6 (`new Transfer(from, to, 5000)`).

(e) A transfer involves two wallets and creates a `Transfer` record, so coordinating that workflow belongs in a service rather than giving `Wallet` extra responsibilities.

## Step 3

Prediction 1:
Moussa → Awa: 50000 FCFA
65000 8000

Real output:
Moussa → Awa: 50000 FCFA
65000 8000

(a) Nowhere; `withdraw(50000)` returned `false` and took nothing from Moussa, but `transfer()` ignored the return value and still called `deposit(50000)` on Awa's wallet, creating 50,000 FCFA out of thin air.

(b) The refused withdrawal scenario (insufficient balance). Message 3 (the return value of `withdraw`) decides between the two.

## Step 4

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant S as service: TransferService
    participant From as from: Wallet
    participant To as to: Wallet
    User->>S: transfer(from, to, 5000)
    S->>From: withdraw(5000)
    From-->>S: accepted?
    alt withdrawal accepted
        S->>To: deposit(5000)
        To-->>S: true
        create participant T as transfer: Transfer
        S->>T: new Transfer(from, to, 5000)
        S-->>User: transfer
    else withdrawal refused
        S-->>User: undefined
    end
```

Question 3: `'t1' is possibly 'undefined'.` and `'t2' is possibly 'undefined'.` Changing the return type of `transfer` to `Transfer | undefined` means `t1` and `t2` can now be `undefined`, so TypeScript refuses calling `.describe()` without checking first.

## Step 5

Prediction 2:
Awa → Moussa: 5000 FCFA
15000 8000
undefined
65000 8000

Question 4:
1. `User->>S: transfer(from, to, amount)`
2. `S->>To: deposit(amount)`
3. `To-->>S: received`
4. `S->>From: withdraw(amount)`
5. `From-->>S: sent`
6. `S-->>User: undefined` (or `new Transfer` then `transfer`)

`deposit` moved before `withdraw`. This brings back the Step 3 problem of creating money out of thin air: Awa receives 50,000 FCFA even though Moussa's withdrawal fails.

## Step 6

Prediction 3:
2 1000
Water true
Electricity false
Internet true

```mermaid
sequenceDiagram
    actor User
    participant P as payer: BillPayer
    participant W as wallet: Wallet
    participant B as bill: Bill
    User->>P: payAll(wallet, bills)
    loop for each bill
        P->>B: getAmount()
        B-->>P: amount
        P->>W: withdraw(amount)
        W-->>P: accepted?
        opt withdrawal accepted
            P->>B: markPaid()
        end
    end
    P-->>User: count
```

Question 5:
(a) `opt`, because there is only an `if` branch (mark the bill paid) and no `else` branch.
(b) No, because `markPaid()` returns `void` and the caller uses no return value.

## Step 7

| Diagram | Message | Receiver's class | Method in `transfer.ts`, with its return type |
|---|---|---|---|
| Step 4 | `withdraw(5000)` | `Wallet` | `withdraw(amount: number): boolean` |
| Step 4 | `deposit(5000)` | `Wallet` | `deposit(amount: number): boolean` |
| Step 4 | `new Transfer(from, to, 5000)` | `Transfer` | `constructor(from: Wallet, to: Wallet, amount: number)` |
| Step 6 | `getAmount()` | `Bill` | `getAmount(): number` |
| Step 6 | `withdraw(amount)` | `Wallet` | `withdraw(amount: number): boolean` |
| Step 6 | `markPaid()` | `Bill` | `markPaid(): void` |

```mermaid
classDiagram
    class Wallet {
        +withdraw(amount: number) boolean
        +deposit(amount: number) boolean
    }
    class Transfer {
        +Transfer(from: Wallet, to: Wallet, amount: number)
    }
    class TransferService
    class Bill {
        +getAmount() number
        +markPaid() void
    }
    class BillPayer
    Transfer "0..*" --> "1" Wallet : from
    Transfer "0..*" --> "1" Wallet : to
    TransferService ..> Wallet
    TransferService ..> Transfer
    BillPayer ..> Wallet
    BillPayer ..> Bill
```

## Part C — first draft

```mermaid
sequenceDiagram
    actor User
    participant S as service: CashOutService
    participant A as agent: Agent
    participant F as fees: FeePolicy
    participant C as customer: Wallet
    participant N as notifier: Notifier
    User->>S: cashOut(customer, agent, amount)
    S->>A: isOpen()
    A-->>S: open?
    alt agent is closed
        S-->>User: undefined
    else agent is open
        S->>F: computeFee(amount)
        F-->>S: fee
        S->>C: withdraw(amount + fee)
        C-->>S: accepted?
        alt withdrawal refused
            S-->>User: undefined
        else withdrawal accepted
            S->>A: addFloat(amount)
            opt amount >= 100000
                S-)N: sendAlert(customer, amount)
            end
            create participant R as receipt: Receipt
            S->>R: new Receipt(customer, agent, amount, fee)
            S-->>User: receipt
        end
    end
```

## Part C — final

```mermaid
sequenceDiagram
    actor User
    participant S as service: CashOutService
    participant A as agent: Agent
    participant F as fees: FeePolicy
    participant C as customer: Wallet
    participant N as notifier: Notifier
    User->>S: cashOut(customer, agent, amount)
    S->>A: isOpen()
    A-->>S: open?
    break agent is closed
        S-->>User: undefined
    end
    S->>F: computeFee(amount)
    F-->>S: fee
    S->>C: withdraw(amount + fee)
    C-->>S: accepted?
    break withdrawal refused
        S-->>User: undefined
    end
    S->>A: addFloat(amount)
    create participant R as receipt: Receipt
    S->>R: new Receipt(customer, agent, amount, fee)
    opt amount >= 100000
        S-)N: sendAlert(customer, amount)
    end
    S-->>User: receipt
```

(a)
1. Replaced the two nested `alt` blocks with `break` fragments so the diagram matches the early `return undefined` guards in `cashOut()`.
2. Moved `create participant R` (`new Receipt`) before the `opt amount >= 100000` SMS alert so the receipt is created right after updating the agent float, matching the exact order in `cashout.ts`.

(b)

```mermaid
classDiagram
    class CashOutService {
        +cashOut(customer: Wallet, agent: Agent, amount: number) Receipt | undefined
    }
    class Agent {
        +isOpen() boolean
        +addFloat(amount: number) void
    }
    class FeePolicy {
        +computeFee(amount: number) number
    }
    class Wallet {
        +withdraw(amount: number) boolean
    }
    class Notifier {
        +sendAlert(customer: Wallet, amount: number) void
    }
    class Receipt {
        +Receipt(customer: Wallet, agent: Agent, amount: number, fee: number)
    }
    CashOutService "0..*" --> "1" FeePolicy
    CashOutService "0..*" --> "1" Notifier
    CashOutService ..> Agent
    CashOutService ..> Wallet
    CashOutService ..> Receipt
    Receipt "0..*" --> "1" Wallet
    Receipt "0..*" --> "1" Agent
    Notifier ..> Wallet
```

(c) `withdraw(50500)` sent to `customer: Wallet`, which returned `false`.
