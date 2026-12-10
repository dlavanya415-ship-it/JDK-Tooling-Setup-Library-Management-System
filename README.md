# Library Management System — Level 5 JDK Tooling Setup

A resilient, Java 21 Library Management System supporting both **Maven (`pom.xml`)** and **Gradle (`build.gradle`)**, complete with a **GitHub Actions CI pipeline**, self-contained **runnable JAR packaging**, strict upfront input and CLI argument validation, non-crashing command execution, SLF4J + Logback console and rolling-file logging, and automated JUnit 5 verification.

---

## 1. Key Design Choices

1. **Dual Build Tooling & Runnable JAR Packaging (`pom.xml` & `build.gradle`)**
   - Both Maven and Gradle target **Java 21** (`-Xlint:all`), bundle **SLF4J 2.0** + **Logback 1.5**, configure **JUnit 5 (Jupiter)**, and declare `com.library.LibraryAppMain` as `Main-Class`.
   - **Maven Shade Plugin (`maven-shade-plugin`)** packages a self-contained runnable uber-JAR (`target/library-management-system-1.0.0.jar`), merging `META-INF/services/` providers via `ServicesResourceTransformer` so SLF4J + Logback initialize reliably without external classpath flags.
   - **Gradle `runnableJar` Task** packages an equivalent standalone JAR (`build/libs/library-management-system-1.0.0-all.jar`) while stripping conflicting signature files (`*.SF`, `*.DSA`, `*.RSA`).

2. **Automated CI Pipeline & Release Verification (`.github/workflows/ci.yml`)**
   - Runs automatically on every `push` (`main`/`master`), `pull_request`, and manual `workflow_dispatch`.
   - Executes two independent jobs on Ubuntu with **Eclipse Temurin JDK 21**:
     - `maven-build-and-verify`: runs `mvn -B test`, builds the runnable JAR with `mvn -B package -DskipTests`, smoke-verifies `--demo` and invalid CLI flags (`--max-commands=999`), confirms `logs/library-app.log` contains SLF4J audit & warning entries, and uploads Surefire test reports + the JAR artifact.
     - `gradle-build-and-verify`: runs `gradle test --no-daemon`, builds `gradle runnableJar --no-daemon`, smoke-verifies `--seed=false --cmd="ADD | ..."`, verifies `logs/library-app.log`, and uploads Gradle test reports + the JAR artifact.

3. **Strict Upfront CLI Argument Parsing (`CliArgumentParser`)**
   - `LibraryAppMain.run(args, service, reader, out)` validates every CLI flag upfront via `CliArgumentParser.parse(args)` before launching the runner.
   - Missing flag values (`--cmd`, `--mode=`), unknown flags, conflicting modes, malformed booleans/integers (`--seed=maybe`, `--max-commands=abc`), and out-of-range limits (`--max-commands=0` or `501`) throw `ValidationException`, log `WARN` via SLF4J, print `[ARGUMENT ERROR]` + usage text, and exit cleanly without crashing the JVM.

4. **Strict Upfront Domain Validation & Non-Crashing Runner (`InputValidator` & `CatalogRunner`)**
   - `InputValidator` verifies ISBN-10/13 check digits, publication year bounds (`1450..current+1`), and copy counts (`1..1000`) before catalog state is mutated.
   - `CatalogRunner.processCommandSafely(String)` catches `ValidationException`, `LibraryException`, and unexpected `RuntimeException` per command, logs diagnostics via SLF4J + Logback, and keeps the session running safely.

5. **SLF4J + Logback Dual Appenders & Test Log Verification**
   - **Console Appender** + **Rolling File Appender** (`logs/library-app.log` via `SizeAndTimeBasedRollingPolicy`, `10MB` per file, `30` days retention, `100MB` cap).
   - `LibraryAppMainTest` attaches a Logback `ListAppender<ILoggingEvent>` to assert that invalid CLI arguments and catalog updates emit the expected SLF4J `WARN`/`INFO` events while `src/test/resources/logback-test.xml` keeps `mvn test` / `gradle test` isolated.

---

## 2. Project Structure

```text
.
├── .github/workflows/ci.yml
├── .gitignore
├── build.gradle
├── pom.xml
├── README.md
├── settings.gradle
└── src
    ├── main
    │   ├── java/com/library
    │   │   ├── LibraryAppMain.java
    │   │   ├── cli/CliArgumentParser.java
    │   │   ├── exception/
    │   │   │   ├── BookNotFoundException.java
    │   │   │   ├── DuplicateBookException.java
    │   │   │   ├── LibraryException.java
    │   │   │   ├── NoCopiesAvailableException.java
    │   │   │   └── ValidationException.java
    │   │   ├── model/Book.java
    │   │   ├── runner/CatalogRunner.java
    │   │   ├── service/LibraryCatalogService.java
    │   │   └── validation/InputValidator.java
    │   └── resources/logback.xml
    └── test
        ├── java/com/library
        │   ├── LibraryAppMainTest.java
        │   ├── cli/CliArgumentParserTest.java
        │   ├── runner/CatalogRunnerTest.java
        │   ├── service/LibraryCatalogServiceTest.java
        │   └── validation/InputValidatorTest.java
        └── resources/logback-test.xml
```

---

## 3. IntelliJ IDEA Setup Instructions

1. **Open as a Maven or Gradle Project**
   - Select **File → Open...** and choose either `pom.xml` (Maven) or `build.gradle` (Gradle), then click **Open as Project**.
2. **Configure JDK 21**
   - Open **File → Project Structure → Project** (`Cmd+;` / `Ctrl+Alt+Shift+S`), set **SDK** to **Java 21**, and **Language level** to **21**.
3. **Sync Dependencies & Run**
   - Click **Reload All Maven Projects** or **Reload All Gradle Projects**.
   - Run `com.library.LibraryAppMain` via the editor gutter, or right-click `src/test/java` → **Run 'All Tests'**.

---

## 4. Git Tracking & `.gitignore` Hygiene

`.gitignore` excludes `target/`, `build/`, `out/`, `.idea/`, `*.iml`, `*.ipr`, `*.iws`, and `logs/` (`*.log`, `*.log.*`):

```bash
git status --ignored
git add .github/workflows/ci.yml pom.xml build.gradle settings.gradle .gitignore README.md src/
git commit -m "Add CI workflow, runnable JAR packaging, and release verification"
```

---

## 5. Build, Test, Package & Release Verification Commands

### Maven

```bash
# Run all JUnit 5 tests
mvn test

# Build self-contained runnable JAR
mvn clean package

# Execute runnable JAR in non-crashing demo mode
java -jar target/library-management-system-1.0.0.jar --demo

# Verify non-crashing CLI argument error handling + SLF4J logging
java -jar target/library-management-system-1.0.0.jar --max-commands=999
```

### Gradle

```bash
# Run all JUnit 5 tests
gradle test

# Build self-contained runnable JAR
gradle runnableJar

# Execute runnable JAR with a single catalog command
java -jar build/libs/library-management-system-1.0.0-all.jar --seed=false --cmd="ADD | 978-0-596-00920-5 | Head First Design Patterns | Eric Freeman | 2004 | 2"

# Run interactive CLI loop
gradle run
```

### Inspect Rolling Logs

```bash
tail -f logs/library-app.log
```
