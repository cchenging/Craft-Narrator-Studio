import os
import shutil
import uuid

class FileUtils:
    """
    文件工具类 - 提供文件操作相关功能
    """
    
    @staticmethod
    def create_unique_filename(directory, extension):
        """
        创建唯一文件名
        
        Args:
            directory: 目录路径
            extension: 文件扩展名
            
        Returns:
            str: 唯一文件名路径
        """
        unique_id = str(uuid.uuid4())
        filename = f"{unique_id}.{extension}"
        return os.path.join(directory, filename)
    
    @staticmethod
    def ensure_directory_exists(directory):
        """
        确保目录存在，如果不存在则创建
        
        Args:
            directory: 目录路径
        """
        os.makedirs(directory, exist_ok=True)
    
    @staticmethod
    def clean_directory(directory, keep_patterns=None):
        """
        清理目录中的文件
        
        Args:
            directory: 目录路径
            keep_patterns: 保留文件的模式列表
        """
        if not os.path.exists(directory):
            return
        
        for filename in os.listdir(directory):
            file_path = os.path.join(directory, filename)
            if os.path.isfile(file_path):
                if keep_patterns:
                    keep = any(pattern in filename for pattern in keep_patterns)
                    if not keep:
                        os.remove(file_path)
                else:
                    os.remove(file_path)
    
    @staticmethod
    def copy_file(src_path, dst_path):
        """
        复制文件
        
        Args:
            src_path: 源文件路径
            dst_path: 目标文件路径
        """
        shutil.copy2(src_path, dst_path)
    
    @staticmethod
    def get_file_size(file_path):
        """
        获取文件大小
        
        Args:
            file_path: 文件路径
            
        Returns:
            int: 文件大小（字节）
        """
        return os.path.getsize(file_path)
    
    @staticmethod
    def get_file_extension(file_path):
        """
        获取文件扩展名
        
        Args:
            file_path: 文件路径
            
        Returns:
            str: 文件扩展名（不含点）
        """
        return os.path.splitext(file_path)[1][1:].lower()