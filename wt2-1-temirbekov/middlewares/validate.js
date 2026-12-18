function validate(schema) {
    return (req, res, next) => {
        const source = req.body || {};
        const fieldErrors = {};

        for (const [field, rules] of Object.entries(schema)) {
            const rawValue = source[field];
            const strValue = rawValue === undefined || rawValue === null ? '' : String(rawValue).trim();

            if (rules.required && strValue === '') {
                fieldErrors[field] = rules.message || `${field} is required`;
                continue;
            }

            if (strValue === '') {
                continue;
            }

            if (rules.type === 'string') {
                if (rules.min !== undefined && strValue.length < rules.min) {
                    fieldErrors[field] = `${field} must be at least ${rules.min} characters`;
                } else if (rules.max !== undefined && strValue.length > rules.max) {
                    fieldErrors[field] = `${field} must be at most ${rules.max} characters`;
                } else if (rules.pattern && !rules.pattern.test(strValue)) {
                    fieldErrors[field] = rules.patternMessage || `${field} has invalid format`;
                }
            } else if (rules.type === 'number' || rules.type === 'integer') {
                const num = Number(strValue);
                if (Number.isNaN(num)) {
                    fieldErrors[field] = `${field} must be a valid number`;
                } else if (rules.type === 'integer' && !Number.isInteger(num)) {
                    fieldErrors[field] = `${field} must be an integer`;
                } else if (rules.min !== undefined && num < rules.min) {
                    fieldErrors[field] = `${field} must be at least ${rules.min}`;
                } else if (rules.max !== undefined && num > rules.max) {
                    fieldErrors[field] = `${field} must be at most ${rules.max}`;
                }
            } else if (rules.type === 'date') {
                const parsed = Date.parse(strValue);
                if (Number.isNaN(parsed)) {
                    fieldErrors[field] = `${field} must be a valid date`;
                }
            } else if (rules.type === 'enum') {
                if (!Array.isArray(rules.values) || !rules.values.includes(strValue)) {
                    fieldErrors[field] = `${field} must be one of: ${rules.values.join(', ')}`;
                }
            }
        }

        if (Object.keys(fieldErrors).length > 0) {
            const err = new Error('Validation failed');
            err.status = 400;
            err.code = 'ValidationError';
            err.fieldErrors = fieldErrors;
            err.values = source;
            return next(err);
        }

        next();
    };
}

module.exports = validate;