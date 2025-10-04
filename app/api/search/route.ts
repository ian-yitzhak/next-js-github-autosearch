import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const username = searchParams.get('username');

  if (!username) {
    return NextResponse.json(
      { error: 'Username is required' },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `https://api.github.com/search/users?q=${encodeURIComponent(username)}&per_page=20`,
      {
        headers: {
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'GitHub-User-Search-App',
        },
        next: { revalidate: 3600 },
      }
    );

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);
      const message =
        (errorBody && (errorBody.error || errorBody.message)) ||
        'Failed to fetch from GitHub API';

      return NextResponse.json(
        { error: message },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('GitHub search failed', error);
    return NextResponse.json(
      { error: 'Unable to reach GitHub right now. Please try again later.' },
      { status: 503 }
    );
  }
}
