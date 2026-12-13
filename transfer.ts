class Wallet {
  private owner: string;
  private balance: number;

  constructor(owner: string, balance: number) {
    this.owner = owner;
    this.balance = balance;
  }

  getOwner(): string {
    return this.owner;
  }

  getBalance(): number {
    return this.balance;
  }

  withdraw(amount: number): boolean {
    if (amount <= 0 || amount > this.balance) return false;
    this.balance -= amount;
    return true;
  }

  deposit(amount: number): boolean {
    if (amount <= 0) return false;
    this.balance += amount;
    return true;
  }
}

class Transfer {
  private from: Wallet;
  private to: Wallet;
  private amount: number;

  constructor(from: Wallet, to: Wallet, amount: number) {
    this.from = from;
    this.to = to;
    this.amount = amount;
  }

  describe(): string {
    return `${this.from.getOwner()} → ${this.to.getOwner()}: ${this.amount} FCFA`;
  }
}

class TransferService {
  transfer(from: Wallet, to: Wallet, amount: number): Transfer | undefined {
    if (!from.withdraw(amount)) {
      return undefined;
    }
    to.deposit(amount);
    return new Transfer(from, to, amount);
  }
}

class Bill {
  private label: string;
  private amount: number;
  private paid: boolean = false;

  constructor(label: string, amount: number) {
    this.label = label;
    this.amount = amount;
  }

  getLabel(): string {
    return this.label;
  }

  getAmount(): number {
    return this.amount;
  }

  isPaid(): boolean {
    return this.paid;
  }

  markPaid(): void {
    this.paid = true;
  }
}

class BillPayer {
  payAll(wallet: Wallet, bills: Bill[]): number {
    let count = 0;
    for (const bill of bills) {
      if (wallet.withdraw(bill.getAmount())) {
        bill.markPaid();
        count++;
      }
    }
    return count;
  }
}

const awa = new Wallet("Awa", 20000);
const moussa = new Wallet("Moussa", 3000);
const service = new TransferService();

const t1 = service.transfer(awa, moussa, 5000);
console.log(t1?.describe());
console.log(awa.getBalance(), moussa.getBalance());

const t2 = service.transfer(moussa, awa, 50000);
console.log(t2?.describe());
console.log(awa.getBalance(), moussa.getBalance());

const fatou = new Wallet("Fatou", 10000);
const bills = [new Bill("Water", 4000), new Bill("Electricity", 9000), new Bill("Internet", 5000)];
const payer = new BillPayer();
console.log(payer.payAll(fatou, bills), fatou.getBalance());
for (const bill of bills) console.log(bill.getLabel(), bill.isPaid());
