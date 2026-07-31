import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.InputMismatchException;
import java.util.Scanner;

/**
 * Banking Information System
 * Console-based Core Java project.
 *
 * Features:
 * 1. Create account
 * 2. Login using account number and PIN
 * 3. Deposit money
 * 4. Withdraw money
 * 5. Check balance
 * 6. View account details
 * 7. View transaction history
 */
public class BankingInformationSystem {

    private static final Scanner SCANNER = new Scanner(System.in);
    private static final ArrayList<BankAccount> ACCOUNTS = new ArrayList<>();
    private static int nextAccountNumber = 1001;

    public static void main(String[] args) {
        seedDemoAccount();

        boolean running = true;

        System.out.println("==========================================");
        System.out.println("       BANKING INFORMATION SYSTEM");
        System.out.println("==========================================");

        while (running) {
            showMainMenu();

            int choice = readInt("Enter your choice: ");

            switch (choice) {
                case 1:
                    createAccount();
                    break;
                case 2:
                    login();
                    break;
                case 3:
                    displayAllAccounts();
                    break;
                case 4:
                    running = false;
                    System.out.println("\nThank you for using the Banking Information System.");
                    break;
                default:
                    System.out.println("\nInvalid choice. Please select a valid option.");
            }
        }

        SCANNER.close();
    }

    private static void showMainMenu() {
        System.out.println("\n--------------- MAIN MENU ---------------");
        System.out.println("1. Create New Account");
        System.out.println("2. Login to Existing Account");
        System.out.println("3. Display All Accounts");
        System.out.println("4. Exit");
        System.out.println("-----------------------------------------");
    }

    private static void createAccount() {
        System.out.println("\n----------- CREATE NEW ACCOUNT ----------");

        String name = readNonEmptyString("Enter account holder name: ");
        String phone = readPhoneNumber();
        int pin = readPin("Create a 4-digit PIN: ");
        double initialDeposit = readPositiveDouble(
                "Enter initial deposit amount (minimum Rs. 500): ",
                500.0
        );

        BankAccount account = new BankAccount(
                nextAccountNumber++,
                name,
                phone,
                pin,
                initialDeposit
        );

        ACCOUNTS.add(account);

        System.out.println("\nAccount created successfully.");
        System.out.println("Your account number is: " + account.getAccountNumber());
        System.out.printf("Current balance: Rs. %.2f%n", account.getBalance());
        System.out.println("Please remember your account number and PIN.");
    }

    private static void login() {
        System.out.println("\n--------------- LOGIN -------------------");

        int accountNumber = readInt("Enter account number: ");
        int pin = readPin("Enter 4-digit PIN: ");

        BankAccount account = findAccount(accountNumber);

        if (account == null || !account.isPinCorrect(pin)) {
            System.out.println("\nInvalid account number or PIN.");
            return;
        }

        System.out.println("\nLogin successful. Welcome, " + account.getHolderName() + "!");
        accountMenu(account);
    }

    private static void accountMenu(BankAccount account) {
        boolean loggedIn = true;

        while (loggedIn) {
            System.out.println("\n------------- ACCOUNT MENU --------------");
            System.out.println("1. Deposit Money");
            System.out.println("2. Withdraw Money");
            System.out.println("3. Check Balance");
            System.out.println("4. View Account Details");
            System.out.println("5. View Transaction History");
            System.out.println("6. Change PIN");
            System.out.println("7. Logout");
            System.out.println("-----------------------------------------");

            int choice = readInt("Enter your choice: ");

            switch (choice) {
                case 1:
                    deposit(account);
                    break;
                case 2:
                    withdraw(account);
                    break;
                case 3:
                    System.out.printf(
                            "%nAvailable balance: Rs. %.2f%n",
                            account.getBalance()
                    );
                    break;
                case 4:
                    account.displayAccountDetails();
                    break;
                case 5:
                    account.displayTransactionHistory();
                    break;
                case 6:
                    changePin(account);
                    break;
                case 7:
                    loggedIn = false;
                    System.out.println("\nLogged out successfully.");
                    break;
                default:
                    System.out.println("\nInvalid choice. Please try again.");
            }
        }
    }

    private static void deposit(BankAccount account) {
        System.out.println("\n------------- DEPOSIT MONEY -------------");

        double amount = readPositiveDouble(
                "Enter amount to deposit: ",
                1.0
        );

        account.deposit(amount);
        System.out.printf(
                "Deposit successful. Updated balance: Rs. %.2f%n",
                account.getBalance()
        );
    }

    private static void withdraw(BankAccount account) {
        System.out.println("\n------------ WITHDRAW MONEY -------------");

        double amount = readPositiveDouble(
                "Enter amount to withdraw: ",
                1.0
        );

        if (account.withdraw(amount)) {
            System.out.printf(
                    "Withdrawal successful. Updated balance: Rs. %.2f%n",
                    account.getBalance()
            );
        } else {
            System.out.println("Withdrawal failed due to insufficient balance.");
        }
    }

    private static void changePin(BankAccount account) {
        System.out.println("\n--------------- CHANGE PIN --------------");

        int oldPin = readPin("Enter current PIN: ");

        if (!account.isPinCorrect(oldPin)) {
            System.out.println("Incorrect current PIN.");
            return;
        }

        int newPin = readPin("Enter new 4-digit PIN: ");
        account.setPin(newPin);
        account.addTransaction("PIN changed successfully");

        System.out.println("PIN changed successfully.");
    }

    private static void displayAllAccounts() {
        System.out.println("\n------------ ALL BANK ACCOUNTS ----------");

        if (ACCOUNTS.isEmpty()) {
            System.out.println("No accounts are available.");
            return;
        }

        System.out.printf(
                "%-12s %-25s %-15s %-15s%n",
                "Account No.",
                "Holder Name",
                "Phone",
                "Balance"
        );
        System.out.println("--------------------------------------------------------------------");

        for (BankAccount account : ACCOUNTS) {
            System.out.printf(
                    "%-12d %-25s %-15s Rs. %-12.2f%n",
                    account.getAccountNumber(),
                    account.getHolderName(),
                    account.getPhone(),
                    account.getBalance()
            );
        }
    }

    private static BankAccount findAccount(int accountNumber) {
        for (BankAccount account : ACCOUNTS) {
            if (account.getAccountNumber() == accountNumber) {
                return account;
            }
        }
        return null;
    }

    private static int readInt(String message) {
        while (true) {
            try {
                System.out.print(message);
                int value = SCANNER.nextInt();
                SCANNER.nextLine();
                return value;
            } catch (InputMismatchException exception) {
                System.out.println("Please enter a valid whole number.");
                SCANNER.nextLine();
            }
        }
    }

    private static double readPositiveDouble(String message, double minimumValue) {
        while (true) {
            try {
                System.out.print(message);
                double value = SCANNER.nextDouble();
                SCANNER.nextLine();

                if (value >= minimumValue) {
                    return value;
                }

                System.out.printf(
                        "Amount must be at least Rs. %.2f.%n",
                        minimumValue
                );
            } catch (InputMismatchException exception) {
                System.out.println("Please enter a valid amount.");
                SCANNER.nextLine();
            }
        }
    }

    private static String readNonEmptyString(String message) {
        while (true) {
            System.out.print(message);
            String value = SCANNER.nextLine().trim();

            if (!value.isEmpty()) {
                return value;
            }

            System.out.println("This field cannot be empty.");
        }
    }

    private static String readPhoneNumber() {
        while (true) {
            System.out.print("Enter 10-digit phone number: ");
            String phone = SCANNER.nextLine().trim();

            if (phone.matches("\\d{10}")) {
                return phone;
            }

            System.out.println("Please enter exactly 10 digits.");
        }
    }

    private static int readPin(String message) {
        while (true) {
            int pin = readInt(message);

            if (pin >= 1000 && pin <= 9999) {
                return pin;
            }

            System.out.println("PIN must contain exactly 4 digits.");
        }
    }

    private static void seedDemoAccount() {
        BankAccount demoAccount = new BankAccount(
                nextAccountNumber++,
                "Demo User",
                "9876543210",
                1234,
                5000.0
        );

        ACCOUNTS.add(demoAccount);
    }

    private static class BankAccount {
        private final int accountNumber;
        private final String holderName;
        private final String phone;
        private int pin;
        private double balance;
        private final ArrayList<String> transactionHistory;

        BankAccount(
                int accountNumber,
                String holderName,
                String phone,
                int pin,
                double initialDeposit
        ) {
            this.accountNumber = accountNumber;
            this.holderName = holderName;
            this.phone = phone;
            this.pin = pin;
            this.balance = initialDeposit;
            this.transactionHistory = new ArrayList<>();

            addTransaction(
                    String.format(
                            "Account opened with initial deposit of Rs. %.2f",
                            initialDeposit
                    )
            );
        }

        int getAccountNumber() {
            return accountNumber;
        }

        String getHolderName() {
            return holderName;
        }

        String getPhone() {
            return phone;
        }

        double getBalance() {
            return balance;
        }

        boolean isPinCorrect(int enteredPin) {
            return pin == enteredPin;
        }

        void setPin(int newPin) {
            pin = newPin;
        }

        void deposit(double amount) {
            balance += amount;
            addTransaction(
                    String.format(
                            "Deposited Rs. %.2f | Balance: Rs. %.2f",
                            amount,
                            balance
                    )
            );
        }

        boolean withdraw(double amount) {
            if (amount > balance) {
                addTransaction(
                        String.format(
                                "Failed withdrawal attempt of Rs. %.2f",
                                amount
                        )
                );
                return false;
            }

            balance -= amount;
            addTransaction(
                    String.format(
                            "Withdrew Rs. %.2f | Balance: Rs. %.2f",
                            amount,
                            balance
                    )
            );
            return true;
        }

        void addTransaction(String description) {
            DateTimeFormatter formatter =
                    DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm:ss");

            transactionHistory.add(
                    LocalDateTime.now().format(formatter)
                            + " - "
                            + description
            );
        }

        void displayAccountDetails() {
            System.out.println("\n------------ ACCOUNT DETAILS ------------");
            System.out.println("Account Number : " + accountNumber);
            System.out.println("Holder Name    : " + holderName);
            System.out.println("Phone Number   : " + phone);
            System.out.printf("Balance        : Rs. %.2f%n", balance);
            System.out.println("-----------------------------------------");
        }

        void displayTransactionHistory() {
            System.out.println("\n--------- TRANSACTION HISTORY -----------");

            if (transactionHistory.isEmpty()) {
                System.out.println("No transactions found.");
                return;
            }

            for (int index = 0; index < transactionHistory.size(); index++) {
                System.out.println(
                        (index + 1)
                                + ". "
                                + transactionHistory.get(index)
                );
            }
        }
    }
}
