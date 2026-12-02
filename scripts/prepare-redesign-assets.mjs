#!/usr/bin/env node
/**
 * Copies the ignored redesign source images into the ignored local prototype
 * directory. This is a local-only helper for previewing the redesign.
 *
 * It never moves or deletes source files. By default existing target files are
 * left untouched; differing files are reported as conflicts and require
 * --force to refresh the generated copy.
 *
 * Usage:
 *   node scripts/prepare-redesign-assets.mjs --dry-run
 *   node scripts/prepare-redesign-assets.mjs
 *   node scripts/prepare-redesign-assets.mjs --force
 */

import { createHash } from 'node:crypto'
import { copyFile, lstat, mkdir, readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const repositoryRoot = path.resolve(scriptDirectory, '..')
const sourceDirectory = path.join(repositoryRoot, 'Bilder', 'redesign-sources')
const targetDirectory = path.join(repositoryRoot, 'public', 'prototype-assets')

const options = {
  dryRun: false,
  force: false,
  help: false,
}

for (const argument of process.argv.slice(2)) {
  if (argument === '--dry-run') {
    options.dryRun = true
  } else if (argument === '--force') {
    options.force = true
  } else if (argument === '--help' || argument === '-h') {
    options.help = true
  } else {
    console.error(`Unbekannte Option: ${argument}`)
    printUsage()
    process.exit(2)
  }
}

if (options.help) {
  printUsage()
  process.exit(0)
}

function printUsage() {
  console.log(`Verwendung: node scripts/prepare-redesign-assets.mjs [Optionen]

Kopiert lokale, nicht freigegebene Redesign-Bilder:
  Quelle:  Bilder/redesign-sources
  Ziel:    public/prototype-assets

Optionen:
  --dry-run   Nur anzeigen, was kopiert würde. Keine Dateien anlegen.
  --force     Vorhandene, abweichende Zieldateien überschreiben.
  -h, --help  Diese Hilfe anzeigen.

Es werden niemals Quelldateien verschoben oder gelöscht. Ohne --force
bleiben vorhandene Zieldateien unverändert; Abweichungen werden gemeldet.`)
}

function relativeToRoot(filePath) {
  return path.relative(repositoryRoot, filePath) || '.'
}

async function pathKind(filePath) {
  try {
    const stats = await lstat(filePath)
    if (stats.isSymbolicLink()) return 'symlink'
    if (stats.isDirectory()) return 'directory'
    if (stats.isFile()) return 'file'
    return 'other'
  } catch (error) {
    if (error && error.code === 'ENOENT') return 'missing'
    throw error
  }
}

async function collectSourceFiles(directory, files, skipped) {
  const entries = await readdir(directory, { withFileTypes: true })
  entries.sort((a, b) => a.name.localeCompare(b.name))

  for (const entry of entries) {
    if (entry.name === '.DS_Store') {
      skipped.push(`${relativeToRoot(path.join(directory, entry.name))} (Systemdatei)`)
      continue
    }

    const absolutePath = path.join(directory, entry.name)

    if (entry.isSymbolicLink()) {
      skipped.push(`${relativeToRoot(absolutePath)} (Symlink wird nicht kopiert)`)
      continue
    }

    if (entry.isDirectory()) {
      await collectSourceFiles(absolutePath, files, skipped)
      continue
    }

    if (entry.isFile()) {
      files.push({
        absolutePath,
        relativePath: path.relative(sourceDirectory, absolutePath),
      })
      continue
    }

    skipped.push(`${relativeToRoot(absolutePath)} (kein reguläres File)`)
  }
}

async function sha256(filePath) {
  const contents = await readFile(filePath)
  return createHash('sha256').update(contents).digest('hex')
}

async function filesHaveSameContent(firstPath, secondPath) {
  const [firstStats, secondStats] = await Promise.all([lstat(firstPath), lstat(secondPath)])

  if (!secondStats.isFile() || firstStats.size !== secondStats.size) {
    return false
  }

  const [firstHash, secondHash] = await Promise.all([sha256(firstPath), sha256(secondPath)])
  return firstHash === secondHash
}

function resolveTarget(relativePath) {
  const targetPath = path.resolve(targetDirectory, relativePath)
  const relativeTarget = path.relative(targetDirectory, targetPath)

  if (relativeTarget.startsWith('..') || path.isAbsolute(relativeTarget)) {
    throw new Error(`Ungültiger Zielpfad außerhalb von public/prototype-assets: ${relativePath}`)
  }

  return targetPath
}

async function main() {
  const sourceKind = await pathKind(sourceDirectory)

  if (sourceKind !== 'directory') {
    console.error(
      `Fehler: Quellordner fehlt oder ist kein Verzeichnis: ${relativeToRoot(sourceDirectory)}\n` +
        'Lege die verifizierten Originale zuerst unter Bilder/redesign-sources/ ab ' +
        '(dieser Ordner ist absichtlich per .gitignore ausgeschlossen).'
    )
    process.exit(1)
  }

  const sourceFiles = []
  const skipped = []
  await collectSourceFiles(sourceDirectory, sourceFiles, skipped)

  if (sourceFiles.length === 0) {
    console.error(
      `Fehler: Keine kopierbaren Dateien in ${relativeToRoot(sourceDirectory)} gefunden.`
    )
    process.exit(1)
  }

  const copies = []
  const refreshes = []
  const identical = []
  const conflicts = []

  for (const file of sourceFiles) {
    const targetPath = resolveTarget(file.relativePath)
    const targetKind = await pathKind(targetPath)

    if (targetKind === 'missing') {
      copies.push({ ...file, targetPath })
      continue
    }

    if (targetKind !== 'file') {
      conflicts.push({
        ...file,
        targetPath,
        reason: `Ziel existiert bereits als ${targetKind}`,
      })
      continue
    }

    if (await filesHaveSameContent(file.absolutePath, targetPath)) {
      identical.push({ ...file, targetPath })
      continue
    }

    if (options.force) {
      refreshes.push({ ...file, targetPath })
    } else {
      conflicts.push({
        ...file,
        targetPath,
        reason: 'Ziel existiert mit abweichendem Inhalt',
      })
    }
  }

  const prefix = options.dryRun ? '[dry-run] ' : ''
  console.log(`${prefix}Quelle: ${relativeToRoot(sourceDirectory)}`)
  console.log(`${prefix}Ziel:   ${relativeToRoot(targetDirectory)}`)
  console.log(`${prefix}Dateien in der Quelle: ${sourceFiles.length}`)
  console.log('')

  for (const file of copies) {
    console.log(`${prefix}KOPIEREN  ${file.relativePath}`)
  }

  for (const file of refreshes) {
    console.log(`${prefix}ERNEUERN  ${file.relativePath}`)
  }

  for (const file of identical) {
    console.log(`${prefix}UNVERÄNDERT ${file.relativePath}`)
  }

  for (const conflict of conflicts) {
    console.log(`${prefix}KONFLIKT  ${conflict.relativePath}: ${conflict.reason}`)
  }

  for (const entry of skipped) {
    console.log(`${prefix}ÜBERSPRUNGEN ${entry}`)
  }

  if (options.dryRun) {
    console.log('')
    console.log(
      `${prefix}Zusammenfassung: ${copies.length} kopieren, ${refreshes.length} erneuern, ` +
        `${identical.length} unverändert, ${conflicts.length} Konflikte, ${skipped.length} übersprungen.`
    )

    if (conflicts.length > 0) {
      console.log(
        `${prefix}Hinweis: Konflikte würden ohne --force nicht überschrieben. ` +
          'Mit --force lassen sich die generierten Kopien aktualisieren.'
      )
    }
    return
  }

  for (const file of [...copies, ...refreshes]) {
    await mkdir(path.dirname(file.targetPath), { recursive: true })
    await copyFile(file.absolutePath, file.targetPath)
  }

  console.log('')
  console.log(
    `Fertig: ${copies.length} kopiert, ${refreshes.length} erneuert, ` +
      `${identical.length} unverändert, ${conflicts.length} Konflikte, ${skipped.length} übersprungen.`
  )

  if (conflicts.length > 0) {
    console.log(
      'Einige vorhandene Zieldateien wurden nicht verändert. ' +
        'Mit --force können sie bewusst überschrieben werden.'
    )
  }

  if (copies.length + refreshes.length > 0) {
    console.log(`Lokale Prototyp-Assets liegen unter ${relativeToRoot(targetDirectory)}.`)
    console.log(
      'Dieser Ordner bleibt per .gitignore ausgeschlossen und darf nicht committet oder deployt werden.'
    )
  }
}

main().catch((error) => {
  console.error(`Fehler beim Vorbereiten der Prototyp-Assets: ${error.message}`)
  process.exit(1)
})
