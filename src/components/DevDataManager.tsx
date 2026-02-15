import React, { useState, useEffect } from 'react';
import { getLocalFiles, readLocalFile, writeLocalFile, deleteLocalFile } from '../lib/fileSystemAdapter';
import { useStore } from '../stores/useStore';
import { FileCode, Trash2, Save, Plus, RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

const DevDataManager: React.FC = () => {
    const { loadFromLocalFiles: refreshStore } = useStore();
    const [files, setFiles] = useState<string[]>([]);
    const [selectedFile, setSelectedFile] = useState<string | null>(null);
    const [fileContent, setFileContent] = useState<string>('');
    const [newFileName, setNewFileName] = useState<string>('');
    const [isCreating, setIsCreating] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(false);

    useEffect(() => {
        loadFiles();
    }, []);

    const loadFiles = async () => {
        setIsLoading(true);
        const fileList = await getLocalFiles();
        setFiles(fileList.sort());
        setIsLoading(false);
    };

    const handleFileSelect = async (filename: string) => {
        try {
            const content = await readLocalFile(filename);
            setSelectedFile(filename);
            setFileContent(JSON.stringify(content, null, 2));
            setIsCreating(false);
        } catch (error) {
            toast.error(`Failed to read ${filename}`);
        }
    };

    const handleSave = async () => {
        if (!selectedFile) return;

        try {
            const parsedContent = JSON.parse(fileContent);
            const success = await writeLocalFile(selectedFile, parsedContent);
            if (success) {
                toast.success(`Saved ${selectedFile}`);
                refreshStore();
            } else {
                toast.error(`Failed to save ${selectedFile}`);
            }
        } catch (error) {
            toast.error('Invalid JSON content');
        }
    };

    const handleDelete = async (filename: string) => {
        if (!confirm(`Are you sure you want to delete ${filename}?`)) return;

        const success = await deleteLocalFile(filename);
        if (success) {
            toast.success(`Deleted ${filename}`);
            if (selectedFile === filename) {
                setSelectedFile(null);
                setFileContent('');
            }
            loadFiles();
            refreshStore();
        } else {
            toast.error(`Failed to delete ${filename}`);
        }
    };

    const handleCreate = async () => {
        if (!newFileName) return;

        // Ensure .json extension
        const filename = newFileName.endsWith('.json') ? newFileName : `${newFileName}.json`;

        const success = await writeLocalFile(filename, []);
        if (success) {
            toast.success(`Created ${filename}`);
            setNewFileName('');
            setIsCreating(false);
            loadFiles();
            handleFileSelect(filename);
            refreshStore();
        } else {
            toast.error(`Failed to create ${filename}`);
        }
    };

    return (
        <div className="flex h-full gap-4 p-4">
            {/* Sidebar - File List */}
            <Card className="w-1/4 min-w-[250px] flex flex-col">
                <CardHeader className="flex flex-row items-center justify-between py-3">
                    <h3 className="text-lg font-semibold text-gray-100">Data Files</h3>
                    <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={loadFiles} title="Refresh" className="p-2">
                            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setIsCreating(true)} title="New File" className="p-2">
                            <Plus className="h-4 w-4" />
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-auto p-2">
                    {isCreating && (
                        <div className="mb-2 flex gap-2 p-2 bg-muted rounded-md items-center">
                            <Input
                                autoFocus
                                placeholder="filename.json"
                                value={newFileName}
                                onChange={(e) => setNewFileName(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                                className="h-8"
                            />
                            <Button size="sm" variant="ghost" onClick={() => setIsCreating(false)} className="h-8 w-8 p-0">
                                <X className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="primary" onClick={handleCreate} className="h-8 w-8 p-0">
                                <Save className="h-4 w-4" />
                            </Button>
                        </div>
                    )}

                    <div className="space-y-1">
                        {files.map(file => (
                            <div
                                key={file}
                                className={`flex items-center justify-between p-2 rounded-md cursor-pointer hover:bg-muted ${selectedFile === file ? 'bg-muted font-medium' : ''}`}
                                onClick={() => handleFileSelect(file)}
                            >
                                <div className="flex items-center gap-2 truncate">
                                    <FileCode className="h-4 w-4 text-blue-500" />
                                    <span className="truncate text-sm" title={file}>{file}</span>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 hover:text-red-500"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(file);
                                    }}
                                >
                                    <Trash2 className="h-3 w-3" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Main Content - Editor */}
            <Card className="flex-1 flex flex-col">
                {selectedFile ? (
                    <>
                        <CardHeader className="flex flex-row items-center justify-between py-3 border-b">
                            <div className="flex items-center gap-2">
                                <FileCode className="h-5 w-5 text-blue-600" />
                                <h3 className="text-lg font-semibold text-gray-100">{selectedFile}</h3>
                            </div>
                            <Button onClick={handleSave} className="gap-2">
                                <Save className="h-4 w-4" />
                                Save Changes
                            </Button>
                        </CardHeader>
                        <CardContent className="flex-1 p-0 flex flex-col">
                            <textarea
                                className="flex-1 w-full h-full p-4 font-mono text-sm resize-none focus:outline-none bg-transparent"
                                value={fileContent}
                                onChange={(e) => setFileContent(e.target.value)}
                                spellCheck={false}
                            />
                        </CardContent>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8">
                        <FileCode className="h-16 w-16 mb-4 opacity-20" />
                        <h3 className="text-xl font-medium">No file selected</h3>
                        <p className="text-sm mt-2">Select a JSON file from the list or create a new one.</p>
                    </div>
                )}
            </Card>
        </div>
    );
};

export default DevDataManager;
