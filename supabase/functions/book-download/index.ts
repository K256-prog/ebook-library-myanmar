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

    // Get bookId from request body
    const body = await req.json();
    const bookId = body.bookId;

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
    
    // Use Google Drive direct download URL
    const downloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`;
    
    console.log(`Fetching file for book: ${book.title} by user ${user.id}`);

    // Fetch the file from Google Drive
    const fileResponse = await fetch(downloadUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    if (!fileResponse.ok) {
      console.error('Failed to fetch file from Google Drive:', fileResponse.status);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch file from Google Drive' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the file content
    const fileBuffer = await fileResponse.arrayBuffer();
    
    // Create a safe filename
    const safeTitle = book.title.replace(/[^a-zA-Z0-9\u1000-\u109F\s]/g, '').trim() || 'book';
    const filename = `${safeTitle}.pdf`;

    console.log(`Download successful: ${book.title} by user ${user.id}`);

    // Return the file as a downloadable response
    return new Response(fileBuffer, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
        'Content-Length': fileBuffer.byteLength.toString(),
      },
    });

  } catch (error) {
    console.error('Error in book-download function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
