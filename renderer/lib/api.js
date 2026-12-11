window.AppAPI = {
  API_URL: 'http://localhost:8005/api',

  request(path, method = 'GET', data = null) {
    return $.ajax({
      url: `${this.API_URL}${path}`,
      method,
      contentType: 'application/json',
      xhrFields: { withCredentials: true },
      data: data ? JSON.stringify(data) : undefined,
    });
  },
};
