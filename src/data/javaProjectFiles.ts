import pomXml from '../../pom.xml?raw';
import buildGradle from '../../build.gradle?raw';
import settingsGradle from '../../settings.gradle?raw';
import gitignoreFile from '../../.gitignore?raw';
import ciWorkflowYml from '../../.github/workflows/ci.yml?raw';
import readmeMd from '../../README.md?raw';
import logbackXml from '../../src/main/resources/logback.xml?raw';
import logbackTestXml from '../../src/test/resources/logback-test.xml?raw';
import libraryAppMainJava from '../../src/main/java/com/library/LibraryAppMain.java?raw';
import cliArgumentParserJava from '../../src/main/java/com/library/cli/CliArgumentParser.java?raw';
import libraryExceptionJava from '../../src/main/java/com/library/exception/LibraryException.java?raw';
import validationExceptionJava from '../../src/main/java/com/library/exception/ValidationException.java?raw';
import duplicateBookExceptionJava from '../../src/main/java/com/library/exception/DuplicateBookException.java?raw';
import bookNotFoundExceptionJava from '../../src/main/java/com/library/exception/BookNotFoundException.java?raw';
import noCopiesAvailableExceptionJava from '../../src/main/java/com/library/exception/NoCopiesAvailableException.java?raw';
import bookJava from '../../src/main/java/com/library/model/Book.java?raw';
import inputValidatorJava from '../../src/main/java/com/library/validation/InputValidator.java?raw';
import libraryCatalogServiceJava from '../../src/main/java/com/library/service/LibraryCatalogService.java?raw';
import catalogRunnerJava from '../../src/main/java/com/library/runner/CatalogRunner.java?raw';
import inputValidatorTestJava from '../../src/test/java/com/library/validation/InputValidatorTest.java?raw';
import libraryCatalogServiceTestJava from '../../src/test/java/com/library/service/LibraryCatalogServiceTest.java?raw';
import catalogRunnerTestJava from '../../src/test/java/com/library/runner/CatalogRunnerTest.java?raw';
import cliArgumentParserTestJava from '../../src/test/java/com/library/cli/CliArgumentParserTest.java?raw';
import libraryAppMainTestJava from '../../src/test/java/com/library/LibraryAppMainTest.java?raw';

export interface ProjectFileEntry {
  path: string;
  category: 'Build & VCS' | 'Main Source' | 'Logging Config' | 'JUnit 5 Tests';
  language: 'xml' | 'gradle' | 'yaml' | 'java' | 'markdown' | 'gitignore';
  content: string;
}

export const JAVA_PROJECT_FILES: ProjectFileEntry[] = [
  {
    path: 'pom.xml',
    category: 'Build & VCS',
    language: 'xml',
    content: pomXml,
  },
  {
    path: 'build.gradle',
    category: 'Build & VCS',
    language: 'gradle',
    content: buildGradle,
  },
  {
    path: 'settings.gradle',
    category: 'Build & VCS',
    language: 'gradle',
    content: settingsGradle,
  },
  {
    path: '.gitignore',
    category: 'Build & VCS',
    language: 'gitignore',
    content: gitignoreFile,
  },
  {
    path: '.github/workflows/ci.yml',
    category: 'Build & VCS',
    language: 'yaml',
    content: ciWorkflowYml,
  },
  {
    path: 'README.md',
    category: 'Build & VCS',
    language: 'markdown',
    content: readmeMd,
  },
  {
    path: 'src/main/resources/logback.xml',
    category: 'Logging Config',
    language: 'xml',
    content: logbackXml,
  },
  {
    path: 'src/test/resources/logback-test.xml',
    category: 'Logging Config',
    language: 'xml',
    content: logbackTestXml,
  },
  {
    path: 'src/main/java/com/library/LibraryAppMain.java',
    category: 'Main Source',
    language: 'java',
    content: libraryAppMainJava,
  },
  {
    path: 'src/main/java/com/library/cli/CliArgumentParser.java',
    category: 'Main Source',
    language: 'java',
    content: cliArgumentParserJava,
  },
  {
    path: 'src/main/java/com/library/runner/CatalogRunner.java',
    category: 'Main Source',
    language: 'java',
    content: catalogRunnerJava,
  },
  {
    path: 'src/main/java/com/library/service/LibraryCatalogService.java',
    category: 'Main Source',
    language: 'java',
    content: libraryCatalogServiceJava,
  },
  {
    path: 'src/main/java/com/library/validation/InputValidator.java',
    category: 'Main Source',
    language: 'java',
    content: inputValidatorJava,
  },
  {
    path: 'src/main/java/com/library/model/Book.java',
    category: 'Main Source',
    language: 'java',
    content: bookJava,
  },
  {
    path: 'src/main/java/com/library/exception/LibraryException.java',
    category: 'Main Source',
    language: 'java',
    content: libraryExceptionJava,
  },
  {
    path: 'src/main/java/com/library/exception/ValidationException.java',
    category: 'Main Source',
    language: 'java',
    content: validationExceptionJava,
  },
  {
    path: 'src/main/java/com/library/exception/DuplicateBookException.java',
    category: 'Main Source',
    language: 'java',
    content: duplicateBookExceptionJava,
  },
  {
    path: 'src/main/java/com/library/exception/BookNotFoundException.java',
    category: 'Main Source',
    language: 'java',
    content: bookNotFoundExceptionJava,
  },
  {
    path: 'src/main/java/com/library/exception/NoCopiesAvailableException.java',
    category: 'Main Source',
    language: 'java',
    content: noCopiesAvailableExceptionJava,
  },
  {
    path: 'src/test/java/com/library/LibraryAppMainTest.java',
    category: 'JUnit 5 Tests',
    language: 'java',
    content: libraryAppMainTestJava,
  },
  {
    path: 'src/test/java/com/library/cli/CliArgumentParserTest.java',
    category: 'JUnit 5 Tests',
    language: 'java',
    content: cliArgumentParserTestJava,
  },
  {
    path: 'src/test/java/com/library/validation/InputValidatorTest.java',
    category: 'JUnit 5 Tests',
    language: 'java',
    content: inputValidatorTestJava,
  },
  {
    path: 'src/test/java/com/library/service/LibraryCatalogServiceTest.java',
    category: 'JUnit 5 Tests',
    language: 'java',
    content: libraryCatalogServiceTestJava,
  },
  {
    path: 'src/test/java/com/library/runner/CatalogRunnerTest.java',
    category: 'JUnit 5 Tests',
    language: 'java',
    content: catalogRunnerTestJava,
  },
];
