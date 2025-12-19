import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      console.error('Authentication error:', authError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get bookId from request body or query params
    let bookId: string | null = null;
    
    if (req.method === 'POST') {
      const body = await req.json();
      bookId = body.bookId;
    } else {
      const url = new URL(req.url);
      bookId = url.searchParams.get('bookId');
    }

    if (!bookId) {
      return new Response(
        JSON.stringify({ error: 'Book ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch the book from database
    const { data: book, error: bookError } = await supabaseClient
      .from('books')
      .select('id, title, drive_link')
      .eq('id', bookId)
      .single();

    if (bookError || !book) {
      console.error('Book fetch error:', bookError);
      return new Response(
        JSON.stringify({ error: 'Book not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!book.drive_link) {
      return new Response(
        JSON.stringify({ error: 'Book has no drive link' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract Google Drive file ID from the link
    const match = book.drive_link.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (!match) {
      return new Response(
        JSON.stringify({ error: 'Invalid drive link format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const fileId = match[1];
    
    // Generate embed URL with security parameters
    // Using /preview endpoint which doesn't show download options
    const embedUrl = `https://drive.google.com/file/d/${fileId}/preview`;

    console.log(`Book reader accessed: ${book.title} by user ${user.id}`);

    return new Response(
      JSON.stringify({ 
        embedUrl,
        title: book.title
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in book-reader function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
