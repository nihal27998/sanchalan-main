import { MainLayout } from '@/components/layout/MainLayout';
import { ExcelUpload } from '@/components/admin/ExcelUpload';

const AdminUpload = () => {
  return (
    <MainLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Upload Raw</h1>
          <p className="text-muted-foreground">
            Import raw leads from Excel and assign to telecallers
          </p>
        </div>
        <ExcelUpload />
      </div>
    </MainLayout>
  );
};

export default AdminUpload;
