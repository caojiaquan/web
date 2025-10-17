// 文件服务使用示例

import type { FileUploadProgress } from './interface'
import { filesService } from './index'

/**
 * 上传文件示例
 */
export async function uploadFileExample() {
  try {
    // 创建一个示例文件（实际使用中应该从用户输入获取）
    const file = new File(['Hello, World!'], 'example.txt', {
      type: 'text/plain',
    })

    // 定义进度回调
    const onProgress = (progress: FileUploadProgress) => {
      console.log(`文件上传进度: ${progress.progress}%`)
      console.log(`当前状态: ${progress.status}`)
      if (progress.error) {
        console.error(`上传错误: ${progress.error}`)
      }
    }

    // 上传文件
    const response = await filesService.uploadFile(
      {
        file,
        description: '这是一个示例文件',
        category: 'document',
      },
      onProgress,
    )

    console.log('文件上传成功:', response.message)
    console.log('文件路径:', response.file_path)
    return response
  }
  catch (error) {
    console.error('上传文件时发生错误:', error)
    throw error
  }
}

/**
 * 获取文件列表示例
 */
export async function getFileListExample() {
  try {
    // 获取文件列表
    const response = await filesService.getFileList({
      page: 1,
      pageSize: 10,
      category: 'document',
      sortBy: 'uploadedAt',
      sortOrder: 'desc',
    })

    if (response.success) {
      console.log('文件列表获取成功:')
      console.log(`总共 ${response.pagination.total} 个文件`)
      console.log('文件列表:', response.data)
      return response.data
    }
    else {
      console.error('获取文件列表失败:', response.message)
      throw new Error(response.message)
    }
  }
  catch (error) {
    console.error('获取文件列表时发生错误:', error)
    throw error
  }
}

/**
 * 删除文件示例
 */
export async function deleteFileExample(id: number) {
  try {
    const response = await filesService.deleteFile({ id })

    if (response.success) {
      console.log('文件删除成功')
    }
    else {
      console.error('文件删除失败:', response.message)
      throw new Error(response.message)
    }
  }
  catch (error) {
    console.error('删除文件时发生错误:', error)
    throw error
  }
}

/**
 * 批量删除文件示例
 */
export async function batchDeleteFilesExample(fileIds: string[]) {
  try {
    const response = await filesService.batchDeleteFiles({ fileIds })

    if (response.success) {
      console.log(`成功删除 ${fileIds.length} 个文件`)
    }
    else {
      console.error('批量删除文件失败:', response.message)
      throw new Error(response.message)
    }
  }
  catch (error) {
    console.error('批量删除文件时发生错误:', error)
    throw error
  }
}

/**
 * 下载文件示例
 */
export async function downloadFileExample(fileId: string, filename?: string) {
  try {
    await filesService.downloadFile(fileId, filename)
    console.log('文件下载成功')
  }
  catch (error) {
    console.error('下载文件时发生错误:', error)
    throw error
  }
}

/**
 * 获取文件预览链接示例
 */
export async function getPreviewUrlExample(fileId: string) {
  try {
    const response = await filesService.getPreviewUrl(fileId)

    if (response.success) {
      console.log('预览链接获取成功:', response.data.url)
      return response.data.url
    }
    else {
      console.error('获取预览链接失败:', response.message)
      throw new Error(response.message)
    }
  }
  catch (error) {
    console.error('获取预览链接时发生错误:', error)
    throw error
  }
}

/**
 * 完整的文件管理流程示例
 */
export async function fileManagementWorkflow() {
  try {
    console.log('开始文件管理流程演示...')

    // 1. 上传文件
    console.log('\n1. 上传文件')
    const uploadedFile = await uploadFileExample()

    // 2. 获取文件列表
    console.log('\n2. 获取文件列表')
    await getFileListExample()

    // 3. 获取文件详情
    console.log('\n3. 获取文件详情')
    const fileDetail = await filesService.getFileById(uploadedFile.id)
    if (fileDetail.success) {
      console.log('文件详情:', fileDetail.data)
    }

    // 4. 获取预览链接
    console.log('\n4. 获取预览链接')
    await getPreviewUrlExample(uploadedFile.id)

    // 5. 下载文件
    console.log('\n5. 下载文件')
    await downloadFileExample(uploadedFile.id, 'downloaded-example.txt')

    // 6. 删除文件
    console.log('\n6. 删除文件')
    await deleteFileExample(uploadedFile.id)

    console.log('\n文件管理流程演示完成！')
  }
  catch (error) {
    console.error('文件管理流程演示失败:', error)
  }
}
