// AWS CloudFront Function (runtime: cloudfront-js-2.0) — attach to Viewer Request
// on the `/christmas`, `/christmas/*`, `/zh/christmas`, and `/zh/christmas/*` behaviors.
//
// Assumes `dist/` is uploaded once to `s3://<your-bucket>/christmas/`.

var SCENES = {
  snowglobe: true,
  express: true,
  lighthouse: true,
  atelier: true,
  teahouse: true,
  rooftop: true
};

function encodeQuery(qs) {
  var parts = [];
  for (var key in qs) {
    var entry = qs[key];
    if (entry.multiValue) {
      for (var i = 0; i < entry.multiValue.length; i++) {
        var mv = entry.multiValue[i].value;
        parts.push(mv ? key + '=' + mv : key);
      }
    } else if (entry.value !== undefined && entry.value !== '') {
      parts.push(key + '=' + entry.value);
    } else {
      parts.push(key);
    }
  }
  return parts.length ? '?' + parts.join('&') : '';
}

function redirect(location) {
  return {
    statusCode: 301,
    statusDescription: 'Moved Permanently',
    headers: { location: { value: location } }
  };
}

function handler(event) {
  var request = event.request;
  var uri = request.uri;
  var query = encodeQuery(request.querystring || {});

  if (uri === '/christmas/' || uri === '/zh/christmas/') {
    return redirect(uri.slice(0, -1) + query);
  }
  if (uri === '/christmas') {
    request.uri = '/christmas/index.html';
    return request;
  }
  if (uri === '/zh/christmas') {
    request.uri = '/christmas/zh/index.html';
    return request;
  }

  var isZh = uri.startsWith('/zh/christmas/');
  var prefix = isZh ? '/zh/christmas/' : '/christmas/';
  if (uri.startsWith(prefix)) {
    var rest = uri.slice(prefix.length);
    if (rest.endsWith('/')) {
      var trimmed = rest.slice(0, -1);
      if (SCENES[trimmed]) return redirect(prefix + trimmed + query);
    }
    if (SCENES[rest]) {
      request.uri = isZh ? '/christmas/zh/' + rest + '.html' : '/christmas/' + rest + '.html';
    }
  }

  return request;
}
