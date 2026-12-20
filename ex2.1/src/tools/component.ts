import { extname } from 'node:path'
import ts from 'typescript'
import { WorkspaceError } from '../security/errors.js'
import type { Workspace } from '../security/workspace.js'

export async function inspectComponent(workspace: Workspace, input: string) {
  const file = await workspace.read(input)
  const extension = extname(file.path).toLowerCase()
  if (extension !== '.tsx' && extension !== '.jsx') {
    throw new WorkspaceError('UNSUPPORTED_FILE', 'Component inspection accepts .tsx and .jsx source files.')
  }
  const source = ts.createSourceFile(
    file.path, file.text, ts.ScriptTarget.Latest, false,
    extension === '.tsx' ? ts.ScriptKind.TSX : ts.ScriptKind.JSX,
  )
  const imports = new Set<string>()
  const exports = new Set<string>()
  const componentCandidates = new Set<string>()
  const addExport = (name: string, isDefault: boolean) => {
    exports.add(isDefault ? 'default' : name)
    if (/^[A-Z]/.test(name)) componentCandidates.add(name)
  }

  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      imports.add(statement.moduleSpecifier.text)
    }
    if (ts.isExportAssignment(statement)) {
      addExport(ts.isIdentifier(statement.expression) ? statement.expression.text : '', true)
      continue
    }
    if (ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause)) {
      for (const element of statement.exportClause.elements) addExport(element.name.text, element.name.text === 'default')
      continue
    }
    const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) : undefined
    if (!modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue
    const isDefault = modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword)
    if (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) {
      addExport(statement.name?.text ?? '', isDefault)
    } else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) addExport(declaration.name.text, false)
      }
    }
  }

  let hasJsx = false
  const pending: ts.Node[] = [source]
  while (pending.length > 0) {
    const node = pending.pop()
    if (!node) break
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)) {
      hasJsx = true
      break
    }
    ts.forEachChild(node, (child) => { pending.push(child) })
  }

  return {
    path: file.path,
    hasJsx,
    imports: [...imports].slice(0, 100),
    exports: [...exports].slice(0, 100),
    componentCandidates: [...componentCandidates].slice(0, 100),
    truncated: Math.max(imports.size, exports.size, componentCandidates.size) > 100,
  }
}
