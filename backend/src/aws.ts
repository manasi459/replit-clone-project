import fs from "fs";
import path from "path";

// Mocking S3 by using a local directory as storage
const MOCK_S3_DIR = path.join(__dirname, "../mock_s3");

if (!fs.existsSync(MOCK_S3_DIR)) {
    fs.mkdirSync(MOCK_S3_DIR, { recursive: true });
}

// Helper to ensure BASE_DIR exists (copied from backend/base)
const BASE_DIR = path.join(__dirname, "../base");

export const fetchS3Folder = async (key: string, localPath: string): Promise<void> => {
    try {
        const sourceDir = path.join(MOCK_S3_DIR, key);
        if (fs.existsSync(sourceDir)) {
            await copyRecursive(sourceDir, localPath);
            console.log(`Mock S3: Fetched ${key} to ${localPath}`);
        } else {
            console.warn(`Mock S3: Source ${key} does not exist in mock storage.`);
        }
    } catch (error) {
        console.error('Error fetching mock folder:', error);
    }
};

export async function copyS3Folder(sourcePrefix: string, destinationPrefix: string): Promise<void> {
    try {
        // If source starts with 'base/', we look in the 'base' directory
        // If it starts with 'code/', we look in 'mock_s3/code'
        let sourceDir: string;
        if (sourcePrefix.startsWith("base/")) {
            sourceDir = path.join(BASE_DIR, sourcePrefix.replace("base/", ""));
        } else {
            sourceDir = path.join(MOCK_S3_DIR, sourcePrefix);
        }

        const destDir = path.join(MOCK_S3_DIR, destinationPrefix);
        
        if (fs.existsSync(sourceDir)) {
            await copyRecursive(sourceDir, destDir);
            console.log(`Mock S3: Copied ${sourcePrefix} to ${destinationPrefix}`);
        } else {
            console.warn(`Mock S3: Source ${sourcePrefix} does not exist.`);
        }
    } catch (error) {
        console.error('Error copying mock folder:', error);
    }
}

export const saveToS3 = async (key: string, filePath: string, content: string): Promise<void> => {
    try {
        const destPath = path.join(MOCK_S3_DIR, key, filePath);
        await createFolder(path.dirname(destPath));
        fs.writeFileSync(destPath, content, "utf8");
        console.log(`Mock S3: Saved ${filePath} to ${key}`);
    } catch (error) {
        console.error('Error saving to mock S3:', error);
    }
}

async function copyRecursive(src: string, dest: string) {
    const exists = fs.existsSync(src);
    if (!exists) return;

    const stats = fs.statSync(src);
    if (stats.isDirectory()) {
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true });
        }
        const files = fs.readdirSync(src);
        for (const file of files) {
            await copyRecursive(path.join(src, file), path.join(dest, file));
        }
    } else {
        fs.copyFileSync(src, dest);
    }
}

function createFolder(dirName: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        fs.mkdir(dirName, { recursive: true }, (err) => {
            if (err) {
                return reject(err)
            }
            resolve()
        });
    })
}