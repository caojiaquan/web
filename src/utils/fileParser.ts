/**
 * 文件解析工具类
 * 支持 CSV 和 Excel 格式的文件解析
 */
import * as XLSX from 'xlsx'

export interface ParsedTableData {
  headers: string[]
  rows: Record<string, any>[]
  totalRows: number
  totalColumns: number
  fileType: 'csv' | 'excel' | 'text'
}

export interface ParseOptions {
  delimiter?: string // CSV分隔符，默认为逗号
  hasHeader?: boolean // 是否包含表头，默认为true
  encoding?: string // 文件编码，默认为utf-8
  maxRows?: number // 最大解析行数，默认无限制
}

class FileParser {
  /**
   * 解析CSV文件内容
   */
  static parseCsv(content: string, options: ParseOptions = {}): ParsedTableData {
    const {
      delimiter = ',',
      hasHeader = true,
      maxRows
    } = options

    // 清理内容并分割行
    const lines = content.trim().split('\n').filter(line => line.trim())

    if (lines.length === 0) {
      throw new Error('文件内容为空')
    }

    let headers: string[] = []
    let dataStartIndex = 0

    // 处理表头
    if (hasHeader && lines.length > 0) {
      headers = this.parseCsvLine(lines[0], delimiter)
      dataStartIndex = 1
    } else {
      // 如果没有表头，根据第一行数据生成默认表头
      const firstRow = this.parseCsvLine(lines[0], delimiter)
      headers = firstRow.map((_, index) => `列${index + 1}`)
      dataStartIndex = 0
    }

    // 解析数据行
    const rows: Record<string, any>[] = []
    const rowLimit = maxRows ? Math.min(lines.length, dataStartIndex + maxRows) : lines.length

    for (let i = dataStartIndex; i < rowLimit; i++) {
      const line = lines[i].trim()
      if (!line) continue

      try {
        const values = this.parseCsvLine(line, delimiter)
        const row: Record<string, any> = { key: `row_${i - dataStartIndex}` }

        headers.forEach((header, index) => {
          const rawValue = values[index] || ''
          row[header] = this.parseValue(rawValue)
        })

        rows.push(row)
      } catch (err) {
        console.warn(`解析第 ${i + 1} 行时出错:`, err)
        continue
      }
    }

    return {
      headers,
      rows,
      totalRows: rows.length,
      totalColumns: headers.length,
      fileType: 'csv'
    }
  }

  /**
   * 解析单行CSV数据，处理引号包围的字段
   */
  private static parseCsvLine(line: string, delimiter: string): string[] {
    const result: string[] = []
    let current = ''
    let inQuotes = false
    let i = 0

    while (i < line.length) {
      const char = line[i]
      const nextChar = line[i + 1]

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          // 转义的双引号
          current += '"'
          i += 2
        } else {
          // 切换引号状态
          inQuotes = !inQuotes
          i++
        }
      } else if (char === delimiter && !inQuotes) {
        // 字段分隔符
        result.push(current.trim())
        current = ''
        i++
      } else {
        current += char
        i++
      }
    }

    // 添加最后一个字段
    result.push(current.trim())
    return result
  }

  /**
   * 解析值，尝试转换为适当的数据类型
   */
  private static parseValue(value: string): any {
    const trimmed = value.trim()

    // 空值
    if (!trimmed) return ''

    // 移除引号
    const unquoted = trimmed.replace(/^["']|["']$/g, '')

    // 布尔值
    if (unquoted.toLowerCase() === 'true') return true
    if (unquoted.toLowerCase() === 'false') return false

    // 数字（整数或浮点数）
    if (/^-?\d+(\.\d+)?$/.test(unquoted)) {
      const num = Number(unquoted)
      if (!isNaN(num)) return num
    }

    // 百分比
    if (unquoted.endsWith('%')) {
      const percentNum = Number(unquoted.slice(0, -1))
      if (!isNaN(percentNum)) return percentNum / 100
    }

    // 日期（简单匹配）
    if (this.isDateString(unquoted)) {
      const date = new Date(unquoted)
      if (!isNaN(date.getTime())) return date.toLocaleDateString()
    }

    return unquoted
  }

  /**
   * 简单的日期字符串检测
   */
  private static isDateString(value: string): boolean {
    // 匹配常见的日期格式
    const datePatterns = [
      /^\d{4}-\d{2}-\d{2}$/, // 2024-01-01
      /^\d{2}\/\d{2}\/\d{4}$/, // 01/01/2024
      /^\d{4}\/\d{2}\/\d{2}$/, // 2024/01/01
      /^\d{2}-\d{2}-\d{4}$/, // 01-01-2024
    ]

    return datePatterns.some(pattern => pattern.test(value))
  }

  /**
   * 检测文件类型
   */
  static detectFileType(fileName: string): 'csv' | 'excel' | 'text' {
    if (!fileName) return 'text'

    const extension = fileName.split('.').pop()?.toLowerCase()

    if (['csv'].includes(extension || '')) {
      return 'csv'
    }

    if (['xlsx', 'xls'].includes(extension || '')) {
      return 'excel'
    }

    return 'text'
  }

  /**
   * 从base64数据中提取文件内容（返回字符串）
   */
  static extractContentFromBase64(base64Data: string): string {
    try {
      let base64String = base64Data

      // 如果是data URL格式，提取base64部分
      if (base64Data.startsWith('data:')) {
        base64String = base64Data.split(',')[1]
      }

      // 清理Base64字符串，移除可能的空白字符
      base64String = base64String.replace(/\s/g, '')

      // 解码Base64
      const binaryString = atob(base64String)

      // 尝试转换为UTF-8文本
      try {
        // 将二进制字符串转换为Uint8Array
        const bytes = new Uint8Array(binaryString.length)
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i)
        }

        // 使用TextDecoder尝试解码为UTF-8
        const decoder = new TextDecoder('utf-8', { fatal: true })
        return decoder.decode(bytes)
      } catch {
        // 如果UTF-8解码失败，返回原始二进制字符串
        return binaryString
      }
    } catch (err) {
      throw new Error(`无法解析文件内容：${err instanceof Error ? err.message : '未知错误'}`)
    }
  }

  /**
   * 从base64数据中提取ArrayBuffer（用于Excel解析）
   */
  static extractArrayBufferFromBase64(base64Data: string): ArrayBuffer {
    try {
      let base64String = base64Data

      // 如果是data URL格式，提取base64部分
      if (base64Data.startsWith('data:')) {
        base64String = base64Data.split(',')[1]
      }

      // 清理Base64字符串，移除可能的空白字符
      base64String = base64String.replace(/\s/g, '')

      // 解码Base64
      const binaryString = atob(base64String)

      // 转换为ArrayBuffer
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }

      return bytes.buffer
    } catch (err) {
      throw new Error(`无法解析文件内容：${err instanceof Error ? err.message : '未知错误'}`)
    }
  }

  /**
   * 检查是否为Excel文件（通过文件头）
   */
  static isExcelFile(content: string): boolean {
    // Excel文件通常以PK开头（ZIP格式）
    if (content.startsWith('PK')) {
      return true
    }

    // 老版本Excel文件的文件头
    const bytes = content.slice(0, 8)
    for (let i = 0; i < bytes.length; i++) {
      const code = bytes.charCodeAt(i)
      if (code === 0xD0 && i < bytes.length - 1 && bytes.charCodeAt(i + 1) === 0xCF) {
        return true // OLE文件格式
      }
    }

    return false
  }

  /**
   * 检查是否为二进制文件内容
   */
  static isBinaryContent(content: string): boolean {
    // 优先检查是否为Excel文件
    if (this.isExcelFile(content)) {
      return true
    }

    // 检查前1000个字符，避免处理大文件时性能问题
    const sampleContent = content.slice(0, 1000)

    // 检查是否包含大量不可打印字符（排除常见的文本字符）
    const nonPrintableCount = sampleContent.split('').filter(char => {
      const code = char.charCodeAt(0)
      // 允许的控制字符：制表符(9)、换行符(10)、回车符(13)
      return code < 32 && code !== 9 && code !== 10 && code !== 13
    }).length

    // 如果不可打印字符超过5%，认为是二进制文件
    return (nonPrintableCount / sampleContent.length) > 0.05
  }

  /**
   * 从JSON数据解析文件内容（新的API格式）
   */
  static parseFileFromJson(
    jsonData: string,
    fileName: string,
    options: ParseOptions = {}
  ): ParsedTableData | { content: string, fileType: 'text' | 'binary' } {
    const fileType = this.detectFileType(fileName)
    console.log('检测到的文件类型:', fileType, '文件名:', fileName)

    try {
      // 尝试解析JSON数据
      const parsedData = JSON.parse(jsonData)

      if (Array.isArray(parsedData) && parsedData.length > 0) {
        // 如果是数组格式，转换为表格数据
        console.log('开始解析JSON数组数据...')
        const result = this.parseJsonArray(parsedData, options)
        console.log('JSON解析成功，行数:', result.totalRows, '列数:', result.totalColumns)
        return result
      } else {
        // 如果不是数组格式，作为文本内容返回
        return {
          content: jsonData,
          fileType: 'text'
        }
      }
    } catch (error) {
      console.error('JSON解析失败:', error)
      // 如果JSON解析失败，尝试作为普通文本处理
      return this.parseFile(jsonData, fileName, options)
    }
  }

  /**
   * 解析JSON数组数据为表格格式
   */
  static parseJsonArray(
    jsonArray: any[],
    options: ParseOptions = {}
  ): ParsedTableData {
    if (jsonArray.length === 0) {
      throw new Error('数据数组为空')
    }

    const { maxRows } = options

    // 获取所有可能的列名
    const allKeys = new Set<string>()
    jsonArray.forEach(item => {
      if (typeof item === 'object' && item !== null) {
        Object.keys(item).forEach(key => allKeys.add(key))
      }
    })

    const headers = Array.from(allKeys)
    console.log('提取的表头:', headers)

    // 解析数据行
    const rows: Record<string, any>[] = []
    const rowLimit = maxRows ? Math.min(jsonArray.length, maxRows) : jsonArray.length

    for (let i = 0; i < rowLimit; i++) {
      const item = jsonArray[i]
      const row: Record<string, any> = { key: `row_${i}` }

      headers.forEach(header => {
        const rawValue = item && typeof item === 'object' ? item[header] : ''
        row[header] = this.parseValue(rawValue != null ? String(rawValue) : '')
      })

      rows.push(row)
    }

    console.log('数据行处理完成，总行数:', rows.length)

    return {
      headers,
      rows,
      totalRows: rows.length,
      totalColumns: headers.length,
      fileType: 'csv' // JSON数据按CSV格式渲染
    }
  }

  /**
   * 解析文件内容（自动检测格式）
   */
  static parseFile(
    content: string,
    fileName: string,
    options: ParseOptions = {}
  ): ParsedTableData | { content: string, fileType: 'text' | 'binary' } {
    const fileType = this.detectFileType(fileName)

    // 优先检查是否为Excel文件
    if (this.isExcelFile(content)) {
      return {
        content: `检测到Excel文件 (${fileName})。\n\n请使用 parseFileFromBase64 方法解析Excel文件。`,
        fileType: 'binary'
      }
    }

    // 检查是否为二进制内容
    if (this.isBinaryContent(content)) {
      return {
        content: '此文件为二进制格式，无法直接显示内容。请下载文件查看。',
        fileType: 'binary'
      }
    }

    switch (fileType) {
      case 'csv':
        try {
          return this.parseCsv(content, options)
        } catch (error) {
          console.warn('CSV解析失败，作为文本显示:', error)
          return { content, fileType: 'text' }
        }

      case 'excel':
        // 如果文件扩展名是Excel但内容不是二进制，尝试作为文本处理
        return { content, fileType: 'text' }

      default:
        return { content, fileType: 'text' }
    }
  }

  /**
   * 验证解析结果
   */
  static validateParsedData(data: ParsedTableData): { valid: boolean, issues: string[] } {
    const issues: string[] = []

    if (data.headers.length === 0) {
      issues.push('表头为空')
    }

    if (data.rows.length === 0) {
      issues.push('数据行为空')
    }

    // 检查数据一致性
    const expectedColumns = data.headers.length
    data.rows.forEach((row, index) => {
      const actualColumns = Object.keys(row).length - 1 // 减去key字段
      if (actualColumns !== expectedColumns) {
        issues.push(`第 ${index + 1} 行列数不匹配：期望 ${expectedColumns} 列，实际 ${actualColumns} 列`)
      }
    })

    return {
      valid: issues.length === 0,
      issues
    }
  }
}

export default FileParser
