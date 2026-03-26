import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Upload, FileSpreadsheet, Check, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface ParsedLead {
  name: string;
  phone: string;
  email?: string;
  company_name?: string;
  lead_source?: string;
}

interface TelecallerOption {
  id: string;
  name: string;
  email: string;
}

export function ExcelUpload() {
  const [parsedData, setParsedData] = useState<ParsedLead[]>([]);
  const [telecallers, setTelecallers] = useState<TelecallerOption[]>([]);
  const [selectedTelecaller, setSelectedTelecaller] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchTelecallers = async () => {
    const { data, error } = await supabase
      .from('user_roles')
      .select('user_id, role')
      .eq('role', 'telecaller');

    if (error) {
      console.error('Error fetching telecallers:', error);
      return;
    }

    if (data) {
      const telecallerIds = data.map(r => r.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, name, email')
        .in('user_id', telecallerIds);

      if (profiles) {
        setTelecallers(profiles.map(p => ({
          id: p.user_id,
          name: p.name || p.email.split('@')[0],
          email: p.email
        })));
      }
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    await fetchTelecallers();

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      const leads: ParsedLead[] = jsonData.map((row: any) => ({
        name: row.Name || row.name || row.NAME || '',
        phone: String(row.Phone || row.phone || row.PHONE || row['Phone Number'] || row['phone number'] || ''),
        email: row.Email || row.email || row.EMAIL || '',
        company_name: row.Company || row.company || row.COMPANY || row['Company Name'] || '',
        lead_source: row.Source || row.source || row.SOURCE || row['Lead Source'] || 'Excel Import',
      })).filter((lead: ParsedLead) => lead.name && lead.phone);

      setParsedData(leads);
      toast.success(`Parsed ${leads.length} leads from Excel`);
    } catch (error) {
      console.error('Error parsing Excel:', error);
      toast.error('Failed to parse Excel file');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedTelecaller) {
      toast.error('Please select a telecaller to assign leads');
      return;
    }

    if (parsedData.length === 0) {
      toast.error('No leads to upload');
      return;
    }

    setIsUploading(true);

    try {
      const leadsToInsert = parsedData.map(lead => ({
        ...lead,
        assigned_to: selectedTelecaller,
        status: 'new',
      }));

      const { error } = await supabase
        .from('leads')
        .insert(leadsToInsert);

      if (error) throw error;

      toast.success(`Successfully uploaded ${parsedData.length} leads`);
      setParsedData([]);
      setSelectedTelecaller('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error: any) {
      console.error('Error uploading leads:', error);
      toast.error(error.message || 'Failed to upload leads');
    } finally {
      setIsUploading(false);
    }
  };

  const downloadTemplate = () => {
    const template = [
      { Name: 'John Doe', Phone: '9876543210', Email: 'john@example.com', Company: 'ABC Corp', Source: 'Website' },
      { Name: 'Jane Smith', Phone: '9876543211', Email: 'jane@example.com', Company: 'XYZ Inc', Source: 'Referral' },
    ];

    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Leads');
    XLSX.writeFile(wb, 'leads_template.xlsx');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5" />
          Import Leads from Excel
        </CardTitle>
        <CardDescription>
          Upload an Excel file with leads data to assign to telecallers
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Label htmlFor="excel-file">Excel File</Label>
            <Input
              id="excel-file"
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileSelect}
              ref={fileInputRef}
              className="mt-1"
            />
          </div>
          <Button variant="outline" onClick={downloadTemplate} className="mt-6">
            Download Template
          </Button>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="ml-2">Parsing Excel file...</span>
          </div>
        )}

        {parsedData.length > 0 && (
          <>
            <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
              <Check className="w-5 h-5 text-status-converted" />
              <span className="font-medium">{parsedData.length} leads ready to import</span>
            </div>

            <div>
              <Label htmlFor="telecaller">Assign to Telecaller</Label>
              <Select value={selectedTelecaller} onValueChange={setSelectedTelecaller}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select a telecaller" />
                </SelectTrigger>
                <SelectContent>
                  {telecallers.map(tc => (
                    <SelectItem key={tc.id} value={tc.id}>
                      {tc.name} ({tc.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {telecallers.length === 0 && (
                <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  No telecallers found. Create telecaller accounts first.
                </p>
              )}
            </div>

            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Source</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedData.slice(0, 5).map((lead, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{lead.name}</TableCell>
                      <TableCell>{lead.phone}</TableCell>
                      <TableCell>{lead.email || '-'}</TableCell>
                      <TableCell>{lead.company_name || '-'}</TableCell>
                      <TableCell>{lead.lead_source || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {parsedData.length > 5 && (
                <div className="p-2 text-center text-sm text-muted-foreground bg-muted">
                  And {parsedData.length - 5} more leads...
                </div>
              )}
            </div>

            <Button
              onClick={handleUpload}
              disabled={!selectedTelecaller || isUploading}
              className="w-full"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload {parsedData.length} Leads
                </>
              )}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
