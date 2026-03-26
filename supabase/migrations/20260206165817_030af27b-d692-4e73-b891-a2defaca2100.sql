-- Create leads table
CREATE TABLE public.leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    company_name TEXT,
    lead_source TEXT,
    status TEXT NOT NULL DEFAULT 'new',
    notes TEXT,
    assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    follow_up_date TIMESTAMP WITH TIME ZONE,
    meeting_date TIMESTAMP WITH TIME ZONE,
    last_call_attempt TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- Admins can do everything
CREATE POLICY "Admins can manage all leads"
ON public.leads
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Telecallers can view their assigned leads
CREATE POLICY "Telecallers can view assigned leads"
ON public.leads
FOR SELECT
TO authenticated
USING (assigned_to = auth.uid());

-- Telecallers can update their assigned leads
CREATE POLICY "Telecallers can update assigned leads"
ON public.leads
FOR UPDATE
TO authenticated
USING (assigned_to = auth.uid());

-- Create call_history table
CREATE TABLE public.call_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE NOT NULL,
    agent_id UUID REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
    outcome TEXT NOT NULL,
    notes TEXT,
    duration INTEGER DEFAULT 0,
    follow_up_date TIMESTAMP WITH TIME ZONE,
    meeting_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on call_history
ALTER TABLE public.call_history ENABLE ROW LEVEL SECURITY;

-- Admins can manage all call history
CREATE POLICY "Admins can manage all call history"
ON public.call_history
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Telecallers can view their call history
CREATE POLICY "Telecallers can view their call history"
ON public.call_history
FOR SELECT
TO authenticated
USING (agent_id = auth.uid());

-- Telecallers can insert their call history
CREATE POLICY "Telecallers can insert call history"
ON public.call_history
FOR INSERT
TO authenticated
WITH CHECK (agent_id = auth.uid());

-- Trigger for leads updated_at
CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();